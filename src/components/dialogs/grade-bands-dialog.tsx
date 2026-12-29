"use client";

import { useCallback, useEffect, useState } from "react";
import { mapCriteriaAreas, type CriteriaAreaModel } from "@/app/admin/criteria/areas";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  criteriaApi,
  parseNormalizedNumber,
  useAcademicYear,
  type ThresholdMode,
} from "@/lib/api";
import type { ThresholdView } from "@/lib/api/endpoints/criteria";
import { cn } from "@/lib/cn";

export type GradeBandsData = {
  year?: number;
  grade?: number;
  onSaved?: () => void | Promise<void>;
};

type RowDraft = {
  area_id: number;
  area_name: string;
  max_score: number;
  s: string;
  a: string;
  b: string;
  hasSaved: boolean;
};

const columns = [
  { caption: "영역", className: "px-gutter-md" },
  { caption: "만점", className: "px-gutter-sm text-right" },
  { caption: "S", className: "px-gutter-sm text-right" },
  { caption: "A", className: "px-gutter-sm text-right" },
  { caption: "B", className: "px-gutter-sm text-right" },
  { caption: "미달성", className: "px-gutter-md text-right" },
  { caption: "삭제", className: "px-gutter-sm text-center" },
];

export default function GradeBandsDialog() {
  const data = useDialogData<GradeBandsData>({});
  const { close } = useDialog();
  const { year: contextYear } = useAcademicYear();
  const activeYear = data.year ?? contextYear;

  const [grade, setGrade] = useState<number>(data.grade ?? 2);
  const [mode, setMode] = useState<ThresholdMode>("RAW_SCORE");
  const [rows, setRows] = useState<RowDraft[]>([]);
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingAreaId, setDeletingAreaId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadThresholds = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [tree, thresholds] = await Promise.all([
        criteriaApi.getTree({ year: activeYear, grade }),
        criteriaApi.getThresholds({ year: activeYear, grade }).catch(() => [] as ThresholdView[]),
      ]);

      const areas: CriteriaAreaModel[] = mapCriteriaAreas(
        tree.areas as Array<Record<string, unknown>>,
      );
      const byArea = new Map<number, ThresholdView>();
      for (const item of thresholds) {
        byArea.set(item.area_id, item);
      }

      const hasAnyRaw = thresholds.some(
        (t) => t.s_min_score != null && t.a_min_score != null && t.b_min_score != null,
      );
      const resolvedMode: ThresholdMode = thresholds.length > 0 && !hasAnyRaw ? "PERCENT" : "RAW_SCORE";
      setMode(resolvedMode);

      setRows(
        areas.map((area) => {
          const t = byArea.get(area.area_id);
          const hasSaved = Boolean(t);
          if (resolvedMode === "RAW_SCORE") {
            const s = t?.s_min_score ?? Math.round((area.max_score * (t?.s_threshold_pct ?? 90)) / 100);
            const a = t?.a_min_score ?? Math.round((area.max_score * (t?.a_threshold_pct ?? 80)) / 100);
            const b = t?.b_min_score ?? Math.round((area.max_score * (t?.b_threshold_pct ?? 70)) / 100);
            return {
              area_id: area.area_id,
              area_name: area.name,
              max_score: area.max_score,
              s: String(s),
              a: String(a),
              b: String(b),
              hasSaved,
            };
          }
          return {
            area_id: area.area_id,
            area_name: area.name,
            max_score: area.max_score,
            s: String(t?.s_threshold_pct ?? 90),
            a: String(t?.a_threshold_pct ?? 80),
            b: String(t?.b_threshold_pct ?? 70),
            hasSaved,
          };
        }),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "등급 급간 정보를 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }, [activeYear, grade]);

  useEffect(() => {
    queueMicrotask(() => {
      void loadThresholds();
    });
  }, [loadThresholds]);

  async function handleDeleteThreshold(row: RowDraft) {
    const gradeLabel = grade === 0 ? "전체(누적)" : `${grade}학년`;
    if (!window.confirm(`${activeYear}학년도 ${gradeLabel} 「${row.area_name}」 급간 설정을 삭제할까요?`)) {
      return;
    }
    setDeletingAreaId(row.area_id);
    setError(null);
    try {
      await criteriaApi.deleteThreshold(row.area_id, { year: activeYear, grade });
      await loadThresholds();
      await data.onSaved?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "등급 급간 삭제 중 오류가 발생했습니다.");
    } finally {
      setDeletingAreaId(null);
    }
  }

  function handleModeChange(nextMode: ThresholdMode) {
    if (nextMode === mode) return;
    setError(null);
    setRows((prev) =>
      prev.map((row) => {
        const sNum = parseNormalizedNumber(row.s) ?? 0;
        const aNum = parseNormalizedNumber(row.a) ?? 0;
        const bNum = parseNormalizedNumber(row.b) ?? 0;
        if (nextMode === "PERCENT") {
          const toPct = (v: number) =>
            row.max_score > 0 ? ((v / row.max_score) * 100).toFixed(2).replace(/\.?0+$/, "") : "0";
          return { ...row, s: toPct(sNum), a: toPct(aNum), b: toPct(bNum) };
        }
        const toRaw = (pct: number) =>
          ((row.max_score * pct) / 100).toFixed(2).replace(/\.?0+$/, "");
        return { ...row, s: toRaw(sNum), a: toRaw(aNum), b: toRaw(bNum) };
      }),
    );
    setMode(nextMode);
  }

  function updateCell(areaId: number, field: "s" | "a" | "b", value: string) {
    setRows((prev) =>
      prev.map((row) => (row.area_id === areaId ? { ...row, [field]: value } : row)),
    );
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (rows.length === 0) {
      setError("저장할 영역 급간 데이터가 없습니다.");
      return;
    }

    const thresholds = [];
    for (const row of rows) {
      const s = parseNormalizedNumber(row.s);
      const a = parseNormalizedNumber(row.a);
      const b = parseNormalizedNumber(row.b);
      if (s === null || a === null || b === null) {
        setError(`${row.area_name}의 S·A·B 값을 모두 숫자로 입력하세요.`);
        return;
      }
      if (!(s > a && a > b && b >= 0)) {
        setError(`${row.area_name}: S > A > B ≥ 0 순서여야 합니다.`);
        return;
      }
      if (mode === "RAW_SCORE") {
        if (row.max_score <= 0 || s > row.max_score) {
          setError(`${row.area_name}: 원점수 S(${s})는 영역 만점(${row.max_score}) 이하여야 합니다.`);
          return;
        }
        thresholds.push({
          area_id: row.area_id,
          grade,
          area_name: row.area_name,
          mode: "RAW_SCORE" as const,
          s_min_score: s,
          a_min_score: a,
          b_min_score: b,
        });
      } else {
        if (s > 100) {
          setError(`${row.area_name}: 백분율 S(${s}%)는 100% 이하여야 합니다.`);
          return;
        }
        thresholds.push({
          area_id: row.area_id,
          grade,
          area_name: row.area_name,
          mode: "PERCENT" as const,
          s_threshold_pct: s,
          a_threshold_pct: a,
          b_threshold_pct: b,
        });
      }
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await criteriaApi.saveThresholds({
        year: activeYear,
        grade,
        mode,
        thresholds,
      });
      await data.onSaved?.();
      close();
    } catch (err) {
      setError(err instanceof Error ? err.message : "등급 급간 저장 중 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const unit = mode === "RAW_SCORE" ? "점" : "%";

  return (
    <DialogFrame labelledBy="cutoffs-title" describedBy="cutoffs-desc" className="max-w-[740px]">
      <DialogHeader
        titleId="cutoffs-title"
        title={`학년 · 영역별 등급 급간 (${activeYear}학년도)`}
        descriptionId="cutoffs-desc"
        description="원점수(RAW_SCORE) 또는 백분율(PERCENT) 모드로 S · A · B 급간을 설정합니다"
      />
      <form aria-busy={isSubmitting} onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
          >
            <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
            <span className="min-w-0 break-words">{error}</span>
          </div>
        ) : null}
        <fieldset disabled={isSubmitting} className="contents">
          <div className="flex flex-col gap-gutter-sm">
            <SegmentedControl
              label="학년 선택"
              defaultIndex={Math.max(0, Math.min(3, grade))}
              size="lg"
              items={[
                { label: "전체(누적)" },
                { label: "1학년" },
                { label: "2학년" },
                { label: "3학년" },
              ]}
              onChange={(index) => setGrade(index)}
            />
            <SegmentedControl
              key={mode}
              label="급간 입력 모드"
              defaultIndex={mode === "RAW_SCORE" ? 0 : 1}
              size="lg"
              items={[{ label: "원점수 (RAW_SCORE)" }, { label: "백분율 (PERCENT)" }]}
              onChange={(index) => handleModeChange(index === 0 ? "RAW_SCORE" : "PERCENT")}
            />
          </div>

          <div className="bg-surface-container-lowest rounded-md border border-outline-variant/40 overflow-x-auto">
            {loading ? (
              <p className="p-gutter-lg text-center font-body text-body-sm text-on-surface-variant">
                급간 정보를 불러오는 중...
              </p>
            ) : rows.length === 0 ? (
              <p className="p-gutter-lg text-center font-body text-body-sm text-on-surface-variant">
                표시할 인증 영역이 없습니다.
              </p>
            ) : (
              <table className="w-full min-w-[540px] border-collapse text-left">
                <thead className="bg-surface-container-low/70 border-b border-outline-variant/40">
                  <tr>
                    {columns.map((item) => (
                      <th
                        key={item.caption}
                        scope="col"
                        className={cn(
                          "py-gutter-xs font-label text-label-md text-on-surface-variant whitespace-nowrap",
                          item.className,
                        )}
                      >
                        {item.caption}
                        {["S", "A", "B"].includes(item.caption) ? ` (${unit})` : ""}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/30">
                  {rows.map((item) => (
                    <tr key={item.area_id}>
                      <td className="px-gutter-md py-gutter-xs font-title text-title-md text-on-surface whitespace-nowrap">
                        {item.area_name}
                      </td>
                      <td className="px-gutter-sm py-gutter-xs text-right font-body text-body-md text-on-surface-variant tabular-nums">
                        {item.max_score}
                      </td>
                      {(["s", "a", "b"] as const).map((field) => (
                        <td key={field} className="px-gutter-sm py-gutter-xs text-right">
                          <input
                            type="number"
                            min={0}
                            max={mode === "RAW_SCORE" ? item.max_score : 100}
                            step="0.01"
                            required
                            value={item[field]}
                            onChange={(event) => updateCell(item.area_id, field, event.target.value)}
                            aria-label={`${item.area_name} ${field.toUpperCase()}`}
                            className="w-20 px-gutter-sm py-gutter-xs rounded-sm border border-outline-variant/50 bg-surface-container-low font-body text-body-sm text-on-surface text-right tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                          />
                        </td>
                      ))}
                      <td className="px-gutter-md py-gutter-xs text-right font-body text-body-sm text-error tabular-nums whitespace-nowrap">
                        {item.b || "0"}
                        {unit} 미만
                      </td>
                      <td className="px-gutter-sm py-gutter-xs text-center whitespace-nowrap">
                        {item.hasSaved ? (
                          <button
                            type="button"
                            disabled={deletingAreaId === item.area_id || isSubmitting}
                            onClick={() => void handleDeleteThreshold(item)}
                            className="px-gutter-xs py-0.5 rounded-sm font-label text-label-sm text-error hover:bg-error-container/50 disabled:opacity-50"
                          >
                            {deletingAreaId === item.area_id ? "삭제 중" : "삭제"}
                          </button>
                        ) : (
                          <span className="font-label text-label-sm text-on-surface-variant">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <p className="font-body text-body-sm text-on-surface-variant">
            {mode === "RAW_SCORE"
              ? "원점수 모드는 각 영역 만점 기준으로 백분율을 자동 산출해 함께 저장합니다."
              : "백분율 모드로 저장하면 기존 원점수 하한값은 초기화(NULL)됩니다."}
          </p>
          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button
              variant="primary"
              size="md"
              pill
              type="submit"
              disabled={loading || rows.length === 0 || isSubmitting}
              className="gap-gutter-sm"
            >
              <Icon name="save" className="text-[18px]" />
              {isSubmitting ? "저장 중..." : "저장"}
            </Button>
          </DialogFooter>
        </fieldset>
      </form>
    </DialogFrame>
  );
}

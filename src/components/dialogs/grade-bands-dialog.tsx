"use client";

import { useCallback, useEffect, useState } from "react";
import { mapCriteriaAreas } from "@/app/admin/criteria/areas";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  ApiError,
  criteriaApi,
  parseNormalizedNumber,
  useAcademicYear,
  type ThresholdMode,
} from "@/lib/api";
import { cn } from "@/lib/cn";
import { useLatestRequest } from "@/lib/hooks/use-latest-request";

export type GradeBandsData = {
  year?: number;
  grade?: number;
  onSaved?: () => void | Promise<void>;
};

type Bands = { s: string; a: string; b: string };

type RowDraft = {
  area_id: number;
  area_name: string;
  max_score: number;
  /** 이미 저장된 급간이 있는지 */
  saved: boolean;
  /** 정하지 않은 영역은 null. 저장할 때 보내지 않는다. */
  bands: Bands | null;
};

const bandFields = ["s", "a", "b"] as const;

/** 순서가 서버의 학년 번호다. 0은 학년을 나누지 않는 누적 기준 */
const gradeLabels = ["전체(누적)", "1학년", "2학년", "3학년"];

/** 새로 정할 때 채워 두는 시작값 */
const starterPercents = { s: 90, a: 80, b: 70 };

function format(value: number): string {
  return String(Number(value.toFixed(2)));
}

function toRaw(percent: number, max: number): string {
  return format((max * percent) / 100);
}

function mapBands(bands: Bands, convert: (value: number) => string): Bands {
  const next = (value: string) => {
    const parsed = parseNormalizedNumber(value);
    return Number.isFinite(parsed) ? convert(parsed) : "";
  };
  return { s: next(bands.s), a: next(bands.a), b: next(bands.b) };
}

export default function GradeBandsDialog() {
  const data = useDialogData<GradeBandsData>({});
  const { close } = useDialog();
  const { year: contextYear } = useAcademicYear();
  const activeYear = data.year ?? contextYear;
  const begin = useLatestRequest();

  const [grade, setGrade] = useState<number>(data.grade ?? 2);
  /** 학년 전환을 취소했을 때 선택 표시를 되돌린다 */
  const [gradeControlKey, setGradeControlKey] = useState(0);
  const [mode, setMode] = useState<ThresholdMode>("RAW_SCORE");
  /** 불러오지 못했으면 null. 이때는 저장할 수 없다. */
  const [rows, setRows] = useState<RowDraft[] | null>(null);
  const [dirty, setDirty] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const isCurrent = begin();
    try {
      const [tree, thresholds] = await Promise.all([
        criteriaApi.getTree({ year: activeYear, grade }),
        criteriaApi.getThresholds({ year: activeYear, grade }),
      ]);
      if (!isCurrent()) return;

      const byArea = new Map(thresholds.map((item) => [item.area_id, item]));
      const usesRaw =
        thresholds.length === 0 ||
        thresholds.some(
          (t) => t.s_min_score != null && t.a_min_score != null && t.b_min_score != null,
        );
      setMode(usesRaw ? "RAW_SCORE" : "PERCENT");
      setRows(
        mapCriteriaAreas(tree.areas as Array<Record<string, unknown>>).map((area) => {
          const t = byArea.get(area.area_id);
          const max = area.max_score;
          let bands: Bands | null = null;
          if (t && usesRaw) {
            bands = {
              s: t.s_min_score != null ? format(t.s_min_score) : toRaw(t.s_threshold_pct, max),
              a: t.a_min_score != null ? format(t.a_min_score) : toRaw(t.a_threshold_pct, max),
              b: t.b_min_score != null ? format(t.b_min_score) : toRaw(t.b_threshold_pct, max),
            };
          } else if (t) {
            bands = {
              s: format(t.s_threshold_pct),
              a: format(t.a_threshold_pct),
              b: format(t.b_threshold_pct),
            };
          }
          return {
            area_id: area.area_id,
            area_name: area.name,
            max_score: max,
            saved: Boolean(t),
            bands,
          };
        }),
      );
      setDirty(false);
    } catch (err) {
      if (!isCurrent()) return;
      setLoadError(err instanceof ApiError ? err.message : "등급 급간을 불러오지 못했습니다.");
    }
  }, [activeYear, begin, grade]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  function retry() {
    setLoadError(null);
    void load();
  }

  function changeGrade(nextGrade: number) {
    if (dirty && !window.confirm(`저장하지 않은 ${gradeLabels[grade]} 급간이 사라집니다. 학년을 바꿀까요?`)) {
      setGradeControlKey((prev) => prev + 1);
      return;
    }
    // 이전 학년의 값이 새 학년 이름으로 보이거나 저장되지 않게 비운다.
    setRows(null);
    setLoadError(null);
    setError(null);
    setDirty(false);
    setGrade(nextGrade);
  }

  function changeMode(nextMode: ThresholdMode) {
    setError(null);
    setDirty(true);
    setMode(nextMode);
    setRows(
      (prev) =>
        prev?.map((row) => {
          if (!row.bands) return row;
          const convert = (value: number) => {
            if (nextMode === "RAW_SCORE") return toRaw(value, row.max_score);
            return row.max_score > 0 ? format((value / row.max_score) * 100) : "";
          };
          return { ...row, bands: mapBands(row.bands, convert) };
        }) ?? null,
    );
  }

  function updateRow(areaId: number, patch: Partial<RowDraft>) {
    setRows(
      (prev) => prev?.map((row) => (row.area_id === areaId ? { ...row, ...patch } : row)) ?? null,
    );
  }

  function addBands(row: RowDraft) {
    const starter = (percent: number) =>
      mode === "RAW_SCORE" ? toRaw(percent, row.max_score) : String(percent);
    setDirty(true);
    updateRow(row.area_id, {
      bands: {
        s: starter(starterPercents.s),
        a: starter(starterPercents.a),
        b: starter(starterPercents.b),
      },
    });
  }

  async function removeBands(row: RowDraft) {
    if (!row.saved) {
      updateRow(row.area_id, { bands: null });
      return;
    }
    if (
      !window.confirm(
        `${activeYear}학년도 ${gradeLabels[grade]} 「${row.area_name}」의 등급 급간을 삭제할까요? 바로 삭제됩니다.`,
      )
    ) {
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      await criteriaApi.deleteThreshold(row.area_id, { year: activeYear, grade });
      updateRow(row.area_id, { bands: null, saved: false });
      await data.onSaved?.();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "등급 급간 삭제 중 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isSubmitting || !rows) return;

    const thresholds = [];
    for (const row of rows) {
      if (!row.bands) continue;
      const s = parseNormalizedNumber(row.bands.s);
      const a = parseNormalizedNumber(row.bands.a);
      const b = parseNormalizedNumber(row.bands.b);
      if (![s, a, b].every(Number.isFinite)) {
        setError(`${row.area_name}: S·A·B 값을 모두 숫자로 입력하세요.`);
        return;
      }
      if (!(s > a && a > b && b >= 0)) {
        setError(`${row.area_name}: S, A, B 순서로 작아져야 하고 0보다 작을 수 없습니다.`);
        return;
      }
      const limit = mode === "RAW_SCORE" ? row.max_score : 100;
      if (s > limit) {
        setError(
          mode === "RAW_SCORE"
            ? `${row.area_name}: S 점수(${s}점)가 영역 만점(${limit}점)보다 큽니다.`
            : `${row.area_name}: S 비율(${s}%)이 100%보다 큽니다.`,
        );
        return;
      }
      thresholds.push({
        area_id: row.area_id,
        grade,
        area_name: row.area_name,
        mode,
        ...(mode === "RAW_SCORE"
          ? { s_min_score: s, a_min_score: a, b_min_score: b }
          : { s_threshold_pct: s, a_threshold_pct: a, b_threshold_pct: b }),
      });
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await criteriaApi.saveThresholds({ year: activeYear, grade, mode, thresholds });
      await data.onSaved?.();
      close();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "등급 급간 저장 중 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const unit = mode === "RAW_SCORE" ? "점" : "%";
  const hasBands = rows?.some((row) => row.bands) ?? false;

  return (
    <DialogFrame
      labelledBy="cutoffs-title"
      describedBy="cutoffs-desc"
      busy={isSubmitting}
      className="max-w-[740px]"
    >
      <DialogHeader
        titleId="cutoffs-title"
        title={`${activeYear}학년도 등급 급간`}
        descriptionId="cutoffs-desc"
        description="영역마다 S · A · B 등급을 받는 최저 기준을 정합니다"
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
              key={gradeControlKey}
              label="학년 선택"
              defaultIndex={grade}
              size="lg"
              items={gradeLabels.map((label) => ({ label }))}
              onChange={changeGrade}
            />
            <SegmentedControl
              key={mode}
              label="급간 입력 방식"
              defaultIndex={mode === "RAW_SCORE" ? 0 : 1}
              size="lg"
              items={[{ label: "원점수" }, { label: "백분율" }]}
              onChange={(index) => changeMode(index === 0 ? "RAW_SCORE" : "PERCENT")}
            />
          </div>

          <div className="bg-surface-container-lowest rounded-md border border-outline-variant/40 overflow-x-auto">
            {loadError ? (
              <div
                role="alert"
                className="p-gutter-lg flex flex-col items-center gap-gutter-sm text-center font-body text-body-sm text-error"
              >
                {loadError}
                <Button variant="secondary" size="compact" onClick={retry}>
                  다시 시도
                </Button>
              </div>
            ) : !rows ? (
              <p className="p-gutter-lg text-center font-body text-body-sm text-on-surface-variant">
                {gradeLabels[grade]} 급간을 불러오는 중...
              </p>
            ) : rows.length === 0 ? (
              <p className="p-gutter-lg text-center font-body text-body-sm text-on-surface-variant">
                {gradeLabels[grade]} 기준에 등록된 인증 영역이 없습니다. 영역을 먼저 추가하세요.
              </p>
            ) : (
              <table className="w-full border-collapse text-left">
                <thead className="bg-surface-container-low/70 border-b border-outline-variant/40">
                  <tr className="font-label text-label-md text-on-surface-variant whitespace-nowrap">
                    <th scope="col" className="px-gutter-sm md:px-gutter-md py-gutter-xs">
                      영역 (만점)
                    </th>
                    {bandFields.map((field) => (
                      <th key={field} scope="col" className="px-gutter-xs md:px-gutter-sm text-right">
                        {field.toUpperCase()} ({unit})
                      </th>
                    ))}
                    <th scope="col" className="px-gutter-sm text-right max-md:hidden">
                      미달성
                    </th>
                    <th scope="col">
                      <span className="sr-only">삭제</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/30">
                  {rows.map((row) => (
                    <tr key={row.area_id}>
                      <td className="px-gutter-sm md:px-gutter-md py-gutter-xs font-label md:font-title text-label-lg md:text-title-md text-on-surface">
                        {row.area_name}{" "}
                        <span className="font-body text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap">
                          ({row.max_score}점)
                        </span>
                      </td>
                      {row.bands ? (
                        <>
                          {bandFields.map((field) => (
                            <td
                              key={field}
                              className="px-gutter-xs md:px-gutter-sm py-gutter-xs text-right"
                            >
                              <input
                                type="number"
                                min={0}
                                max={mode === "RAW_SCORE" ? row.max_score : 100}
                                step="0.01"
                                required
                                value={row.bands?.[field] ?? ""}
                                onChange={(event) => {
                                  setDirty(true);
                                  updateRow(row.area_id, {
                                    bands: { ...row.bands!, [field]: event.target.value },
                                  });
                                }}
                                aria-label={`${row.area_name} ${field.toUpperCase()} 최저 기준`}
                                className="w-14 md:w-20 min-h-10 px-gutter-xs md:px-gutter-sm rounded-sm border border-outline-variant/50 bg-surface-container-low font-body text-body-sm text-on-surface text-right tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                              />
                            </td>
                          ))}
                          <td className="px-gutter-sm py-gutter-xs text-right font-body text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap max-md:hidden">
                            {row.bands.b ? `${row.bands.b}${unit} 미만` : "—"}
                          </td>
                          <td className="md:px-gutter-xs py-gutter-xs text-center">
                            <button
                              type="button"
                              aria-label={`${row.area_name} 급간 삭제`}
                              onClick={() => void removeBands(row)}
                              className="w-10 h-10 inline-flex items-center justify-center rounded-sm text-on-surface-variant hover:text-error"
                            >
                              <Icon name="delete" className="text-[18px]" />
                            </button>
                          </td>
                        </>
                      ) : (
                        <td colSpan={5} className="px-gutter-sm py-gutter-xs text-right">
                          <span className="font-body text-body-sm text-on-surface-variant">
                            정하지 않음
                          </span>
                          <Button
                            variant="text"
                            size="compact"
                            label="md"
                            aria-label={`급간 정하기, ${row.area_name}`}
                            onClick={() => addBands(row)}
                          >
                            급간 정하기
                          </Button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <p className={cn("font-body text-body-sm text-on-surface-variant", !hasBands && "hidden")}>
            {mode === "RAW_SCORE"
              ? "영역 만점 안에서 점수로 정합니다."
              : "영역 만점에 대한 비율로 정합니다. 백분율로 저장하면 원점수로 정해 둔 기준은 지워집니다."}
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
              disabled={!hasBands}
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

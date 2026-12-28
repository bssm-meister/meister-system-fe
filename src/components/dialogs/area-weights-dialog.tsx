"use client";

import { useEffect, useMemo, useState } from "react";
import { mapCriteriaAreas, type CriteriaAreaModel } from "@/app/admin/criteria/areas";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ApiError, criteriaApi, parseNormalizedNumber, useAcademicYear } from "@/lib/api";
import { cn } from "@/lib/cn";

export type AreaWeightsData = {
  year?: number;
  grade?: number;
  areas?: CriteriaAreaModel[];
  onSaved?: () => void | Promise<void>;
};

type WeightRow = {
  area_id: number;
  name: string;
  max_score: number;
  weight: string;
};

export default function AreaWeightsDialog() {
  const data = useDialogData<AreaWeightsData>({});
  const { close } = useDialog();
  const { year: contextYear } = useAcademicYear();
  const activeYear = data.year ?? contextYear;
  const activeGrade = data.grade ?? 2;

  const [rows, setRows] = useState<WeightRow[]>(() =>
    (data.areas ?? []).map((area) => ({
      area_id: area.area_id,
      name: area.name,
      max_score: area.max_score,
      weight: area.ratio !== null && area.ratio !== undefined ? String(area.ratio) : "0",
    })),
  );
  const [loading, setLoading] = useState(!data.areas || data.areas.length === 0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (data.areas && data.areas.length > 0) return;
    let active = true;
    queueMicrotask(() => {
      if (active) setLoading(true);
    });
    void criteriaApi
      .getTree({ year: activeYear, grade: activeGrade })
      .then((tree) => {
        if (!active) return;
        const mapped = mapCriteriaAreas(tree.areas as Array<Record<string, unknown>>);
        setRows(
          mapped.map((area) => ({
            area_id: area.area_id,
            name: area.name,
            max_score: area.max_score,
            weight: area.ratio !== null && area.ratio !== undefined ? String(area.ratio) : "0",
          })),
        );
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "영역 목록을 불러오지 못했습니다.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeYear, activeGrade, data.areas]);

  const totalWeight = useMemo(() => {
    return rows.reduce((sum, row) => {
      const value = parseNormalizedNumber(row.weight);
      return sum + (value !== null && Number.isFinite(value) ? value : 0);
    }, 0);
  }, [rows]);

  const isExactHundred = Math.abs(totalWeight - 100) < 0.001;
  const formattedTotal = Number.isInteger(totalWeight)
    ? String(totalWeight)
    : totalWeight.toFixed(2).replace(/\.?0+$/, "");

  function updateWeight(areaId: number, value: string) {
    setRows((prev) =>
      prev.map((row) => (row.area_id === areaId ? { ...row, weight: value } : row)),
    );
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (rows.length === 0) {
      setError("수정할 인증 영역이 없습니다.");
      return;
    }

    const entries: Array<{ area_id: number; weight: number }> = [];
    for (const row of rows) {
      const parsed = parseNormalizedNumber(row.weight);
      if (parsed === null || parsed < 0 || parsed > 100) {
        setError(`${row.name}: 비율(%)은 0 ~ 100 범위여야 합니다.`);
        return;
      }
      entries.push({ area_id: row.area_id, weight: parsed });
    }

    if (!isExactHundred) {
      setError(`영역 비율 합계는 100%여야 합니다. (현재 합계: ${formattedTotal}%)`);
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await criteriaApi.updateAreaWeights(activeYear, activeGrade, { areas: entries });
      await data.onSaved?.();
      close();
    } catch (err) {
      setError(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : "영역 비율 일괄 저장 중 오류가 발생했습니다.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="area-weights-title"
      describedBy="area-weights-desc"
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="area-weights-title"
        title="영역 비율 일괄 수정"
        descriptionId="area-weights-desc"
        description={`${activeYear}학년도 ${activeGrade}학년 인증 영역의 반영 비율(%) 합계를 100%로 맞춥니다`}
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
        <fieldset disabled={isSubmitting || loading} className="contents">
          <div className="bg-surface-container-lowest rounded-md border border-outline-variant/40 overflow-hidden">
            {loading ? (
              <p className="p-gutter-lg text-center font-body text-body-sm text-on-surface-variant">
                영역 비율을 불러오는 중...
              </p>
            ) : rows.length === 0 ? (
              <p className="p-gutter-lg text-center font-body text-body-sm text-on-surface-variant">
                표시할 인증 영역이 없습니다.
              </p>
            ) : (
              <table className="w-full border-collapse text-left">
                <thead className="bg-surface-container-low/70 border-b border-outline-variant/40">
                  <tr>
                    <th
                      scope="col"
                      className="px-gutter-md py-gutter-xs font-label text-label-md text-on-surface-variant"
                    >
                      영역
                    </th>
                    <th
                      scope="col"
                      className="px-gutter-sm py-gutter-xs font-label text-label-md text-on-surface-variant text-right"
                    >
                      만점
                    </th>
                    <th
                      scope="col"
                      className="px-gutter-md py-gutter-xs font-label text-label-md text-on-surface-variant text-right"
                    >
                      비율 (%)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/30">
                  {rows.map((row) => (
                    <tr key={row.area_id}>
                      <td className="px-gutter-md py-gutter-xs font-title text-title-md text-on-surface">
                        {row.name}
                      </td>
                      <td className="px-gutter-sm py-gutter-xs text-right font-body text-body-sm text-on-surface-variant tabular-nums">
                        {row.max_score}
                      </td>
                      <td className="px-gutter-md py-gutter-xs text-right">
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            max={100}
                            step="0.01"
                            required
                            aria-label={`${row.name} 비율(%)`}
                            value={row.weight}
                            onChange={(event) => updateWeight(row.area_id, event.target.value)}
                            className="w-24 px-gutter-sm py-gutter-xs rounded-sm border border-outline-variant/50 bg-surface-container-low font-body text-body-sm text-on-surface text-right tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                          />
                          <span className="font-label text-label-md text-on-surface-variant">%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div
            role="status"
            className={cn(
              "rounded-md px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm",
              isExactHundred
                ? "bg-success-container text-on-success-container"
                : "bg-warning-container/80 text-on-warning-container",
            )}
          >
            <span className="font-label text-label-md tabular-nums">
              합계: {formattedTotal}%
            </span>
            <Badge tone={isExactHundred ? "success" : "warning"} size="sm">
              {isExactHundred ? "정상 (100%)" : `차이 ${(100 - totalWeight).toFixed(2).replace(/\.?0+$/, "")}%`}
            </Badge>
          </div>

          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button
              variant="primary"
              size="md"
              pill
              type="submit"
              disabled={loading || rows.length === 0 || !isExactHundred || isSubmitting}
              className="gap-gutter-sm"
            >
              <Icon name="save" className="text-[18px]" />
              {isSubmitting ? "저장 중..." : "비율 일괄 저장"}
            </Button>
          </DialogFooter>
        </fieldset>
      </form>
    </DialogFrame>
  );
}

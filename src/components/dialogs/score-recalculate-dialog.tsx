"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";
import { adminApi, ApiError, useAcademicYear } from "@/lib/api";
import type { RecalculatedResult } from "@/lib/api/endpoints/admin";

export type ScoreRecalculateDialogData = {
  year?: number;
  onSaved?: (result: RecalculatedResult) => void;
};

export default function ScoreRecalculateDialog() {
  const data = useDialogData<ScoreRecalculateDialogData>({});
  const { year: activeYear, years } = useAcademicYear();

  const [selectedYear, setSelectedYear] = useState<number>(data.year ?? activeYear);
  const [grade, setGrade] = useState<number | "">("");
  const [fixAnomalies, setFixAnomalies] = useState(false);
  const [result, setResult] = useState<RecalculatedResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const yearOptions = years.includes(selectedYear) ? years : [selectedYear, ...years];

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isRunning) return;
    setIsRunning(true);
    setError(null);
    try {
      const res = await adminApi.recalculate({
        year: selectedYear,
        grade: grade === "" ? null : grade,
        fix_anomalies: fixAnomalies,
      });
      setResult(res);
      data.onSaved?.(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "점수 재계산 중 오류가 발생했습니다.");
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="recalc-title"
      describedBy="recalc-desc"
      role="alertdialog"
      className="max-w-[480px]"
    >
      <DialogHeader
        titleId="recalc-title"
        title={result ? "점수 재계산 완료" : "전교생 점수를 다시 계산할까요?"}
        icon={result ? "check_circle" : "warning"}
        tone={result ? "success" : "warning"}
      />
      {error ? (
        <div
          role="alert"
          className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
        >
          <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
          <span className="min-w-0 break-words">{error}</span>
        </div>
      ) : null}
      {result ? (
        <div className="flex flex-col gap-gutter-md">
          <div className="grid grid-cols-3 gap-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant/40 p-gutter-md tabular-nums">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface-variant">재계산 대상</span>
              <span className="font-title text-title-lg text-on-surface">
                {result.recalculated_count}명
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs pl-gutter-sm border-l border-outline-variant/40">
              <span className="font-label text-label-md text-on-surface-variant">이상 보정</span>
              <span className="font-title text-title-lg text-primary">
                {result.fixed_anomalies_count}건
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs pl-gutter-sm border-l border-outline-variant/40">
              <span className="font-label text-label-md text-on-surface-variant">소요 시간</span>
              <span className="font-title text-title-lg text-on-surface">
                {result.elapsed_time_ms}ms
              </span>
            </div>
          </div>
          <DialogFooter>
            <Button variant="primary" size="md" pill closesDialog>
              확인
            </Button>
          </DialogFooter>
        </div>
      ) : (
        <form
          aria-busy={isRunning}
          onSubmit={(e) => void handleSubmit(e)}
          className="flex flex-col gap-gutter-md"
        >
          <p
            id="recalc-desc"
            className="font-body text-body-md text-on-surface-variant text-pretty tabular-nums"
          >
            선택한 학년도 기준표로 학생 인증 점수를 다시 계산합니다.
          </p>
          <div className="grid grid-cols-2 gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="recalc-year" className="font-label text-label-md text-on-surface">
                학년도
              </label>
              <select
                id="recalc-year"
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md tabular-nums"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}학년도
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="recalc-grade" className="font-label text-label-md text-on-surface">
                대상 학년
              </label>
              <select
                id="recalc-grade"
                value={grade}
                onChange={(e) => setGrade(e.target.value ? Number(e.target.value) : "")}
                className="min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md"
              >
                <option value="">전체 학년</option>
                <option value={1}>1학년</option>
                <option value={2}>2학년</option>
                <option value={3}>3학년</option>
              </select>
            </div>
          </div>
          <label className="flex items-center gap-gutter-sm cursor-pointer">
            <input
              type="checkbox"
              checked={fixAnomalies}
              onChange={(e) => setFixAnomalies(e.target.checked)}
              className="rounded border-outline-variant text-primary focus:ring-primary"
            />
            <span className="font-body text-body-md text-on-surface">
              이상 데이터 자동 보정 (fix_anomalies)
            </span>
          </label>
          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button
              variant="primary"
              size="md"
              pill
              type="submit"
              disabled={isRunning}
              className="gap-gutter-sm"
            >
              <Icon name="calculate" className="text-[18px]" />
              {isRunning ? "재계산 중..." : "재계산 시작"}
            </Button>
          </DialogFooter>
        </form>
      )}
    </DialogFrame>
  );
}

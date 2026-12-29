"use client";

import { useCallback, useEffect, useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ApiError, teacherApi, useAcademicYear } from "@/lib/api";
import { useLatestRequest } from "@/lib/hooks/use-latest-request";

export type MonthlyCloseData = {
  year?: number;
  initialMonth?: number;
  onClosed?: () => void | Promise<void>;
};

type MonthlyEvaluationSummary = {
  academic_year: number;
  grade: number;
  evaluation_month: number;
  is_closed: boolean;
  total_students: number;
  evaluated_count: number;
  pending_count: number;
};

const MONTHS = [3, 4, 5, 6, 7] as const;

export default function MonthlyCloseDialog() {
  const data = useDialogData<MonthlyCloseData>({});
  const { year: contextYear } = useAcademicYear();
  const targetYear = data.year ?? contextYear;

  const [month, setMonth] = useState<number>(
    data.initialMonth && data.initialMonth >= 3 && data.initialMonth <= 7 ? data.initialMonth : 3,
  );
  const begin = useLatestRequest();
  const [comment, setComment] = useState("");
  /** 고른 달의 현황. 불러오지 못했으면 error만 있다. */
  const [result, setResult] = useState<{
    month: number;
    summary: MonthlyEvaluationSummary | null;
    error: string | null;
  } | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [closedMessage, setClosedMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    const isCurrent = begin();
    try {
      const summary = (await teacherApi.monthlyEvaluations({
        year: targetYear,
        month,
      })) as MonthlyEvaluationSummary;
      if (isCurrent()) setResult({ month, summary, error: null });
    } catch (err) {
      if (!isCurrent()) return;
      const message = err instanceof ApiError ? err.message : "평가 현황을 불러오지 못했습니다.";
      setResult({ month, summary: null, error: message });
    }
  }, [begin, month, targetYear]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const current = result?.month === month ? result : null;
  const summary = current?.summary ?? null;

  function changeMonth(nextMonth: number) {
    setMonth(nextMonth);
    setAcknowledged(false);
    setError(null);
    setClosedMessage(null);
  }

  function retry() {
    setResult(null);
    void load();
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isSubmitting || !summary || summary.is_closed || !acknowledged) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await teacherApi.closeMonthlyEvaluation({
        year: targetYear,
        month,
        comment: comment.trim() || null,
      });
      setClosedMessage(`${targetYear}학년도 3학년 ${month}월 평가를 마감했습니다.`);
      setResult({ month, summary: { ...summary, is_closed: true }, error: null });
      await data.onClosed?.();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "월별 평가를 마감하지 못했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="monthly-close-title"
      describedBy="monthly-close-desc"
      busy={isSubmitting}
      className="max-w-[540px]"
    >
      <DialogHeader
        titleId="monthly-close-title"
        title="3학년 월별 평가 마감"
        descriptionId="monthly-close-desc"
        description={`${targetYear}학년도 3학년 1학기(3~7월) 평가를 달마다 마감합니다`}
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
        {closedMessage ? (
          <div
            role="status"
            className="px-gutter-md py-gutter-sm rounded-md bg-success-container text-on-success-container font-body text-body-sm"
          >
            {closedMessage}
          </div>
        ) : null}
        <fieldset disabled={isSubmitting} className="contents">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="close-month" className="font-label text-label-md text-on-surface">
              평가월 (3~7월)
            </label>
            <select
              id="close-month"
              value={month}
              onChange={(event) => changeMonth(Number(event.target.value))}
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            >
              {MONTHS.map((m) => (
                <option key={m} value={m}>
                  {targetYear}학년도 {m}월
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-md bg-surface-container-low p-gutter-md flex items-center justify-between gap-gutter-sm">
            {!current ? (
              <span className="font-body text-body-sm text-on-surface-variant">
                {month}월 평가 현황을 불러오는 중...
              </span>
            ) : summary ? (
              <>
                <div className="flex flex-col gap-0.5">
                  <span className="font-label text-label-md text-on-surface-variant">
                    3학년 평가 현황
                  </span>
                  <span className="font-title text-title-md text-on-surface tabular-nums">
                    완료 {summary.evaluated_count} / {summary.total_students}명 (대기{" "}
                    {summary.pending_count}명)
                  </span>
                </div>
                <Badge tone={summary.is_closed ? "neutral" : "info"}>
                  {summary.is_closed ? "마감됨" : "진행중"}
                </Badge>
              </>
            ) : (
              <>
                <span role="alert" className="font-body text-body-sm text-error">
                  {current.error}
                </span>
                <Button variant="secondary" size="compact" onClick={retry} className="shrink-0">
                  다시 시도
                </Button>
              </>
            )}
          </div>

          {summary && !summary.is_closed ? (
            <>
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="close-comment" className="font-label text-label-md text-on-surface">
                  마감 비고 (선택)
                </label>
                <textarea
                  id="close-comment"
                  rows={2}
                  maxLength={2000}
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  placeholder="마감 사유나 특이사항을 입력하세요."
                  className="w-full px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface resize-none focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div
                role="note"
                className="rounded-md bg-error-container/70 px-gutter-md py-gutter-sm flex items-start gap-gutter-sm"
              >
                <Icon name="warning" className="text-[18px] text-error shrink-0 mt-0.5" />
                <p className="font-body text-body-sm text-on-error-container text-pretty">
                  마감하면 3학년 {month}월 증빙은 제출하거나 다시 내거나 심사를 고칠 수 없습니다.
                </p>
              </div>
              <label className="flex items-start gap-gutter-sm cursor-pointer font-body text-body-md text-on-surface">
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(event) => setAcknowledged(event.target.checked)}
                  className="mt-1 rounded-xs border-outline-variant text-primary focus:ring-primary"
                />
                <span>
                  {summary.pending_count > 0
                    ? `아직 평가가 끝나지 않은 학생 ${summary.pending_count}명이 있음을 확인했으며, ${month}월을 마감합니다.`
                    : `${targetYear}학년도 3학년 ${month}월을 마감합니다.`}
                </span>
              </label>
            </>
          ) : null}
          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              닫기
            </Button>
            <Button
              variant="primary"
              size="md"
              pill
              type="submit"
              disabled={!summary || summary.is_closed || !acknowledged}
              className="gap-gutter-sm"
            >
              <Icon name="lock" className="text-[18px]" />
              {isSubmitting ? "마감 중..." : summary?.is_closed ? "이미 마감됨" : `${month}월 마감`}
            </Button>
          </DialogFooter>
        </fieldset>
      </form>
    </DialogFrame>
  );
}

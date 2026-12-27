"use client";

import { useEffect, useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { apiPost, teacherApi, useAcademicYear } from "@/lib/api";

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
  const { close } = useDialog();
  const { year: contextYear } = useAcademicYear();
  const targetYear = data.year ?? contextYear;

  const [month, setMonth] = useState<number>(
    data.initialMonth && data.initialMonth >= 3 && data.initialMonth <= 7 ? data.initialMonth : 3,
  );
  const [comment, setComment] = useState("");
  const [summary, setSummary] = useState<MonthlyEvaluationSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [closedMessage, setClosedMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setLoading(true);
      setError(null);
      setClosedMessage(null);
    });
    void teacherApi
      .monthlyEvaluations({ year: targetYear, month })
      .then((res) => {
        if (active) setSummary(res as MonthlyEvaluationSummary);
      })
      .catch(() => {
        if (active) setSummary(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [targetYear, month]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);
    setClosedMessage(null);
    try {
      // BE TCH-05 MonthlyCloseRequest: { year, month: 3..7, comment? }
      await apiPost<{ year: number; month: number; is_closed: true }>(
        "/teachers/evaluations/monthly/close",
        {
          year: targetYear,
          month,
          comment: comment.trim() || null,
        },
      );
      setClosedMessage(`${targetYear}학년도 3학년 ${month}월 평가가 마감 확정되었습니다.`);
      setSummary((prev) => (prev ? { ...prev, is_closed: true } : prev));
      await data.onClosed?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "월별 평가 마감 처리 중 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="monthly-close-title"
      describedBy="monthly-close-desc"
      className="max-w-[540px]"
    >
      <DialogHeader
        titleId="monthly-close-title"
        title="3학년 월별 평가 마감 (TCH-05)"
        descriptionId="monthly-close-desc"
        description={`관리자 전용 · ${targetYear}학년도 3학년 1학기(3~7월) 평가 차수를 마감 확정합니다`}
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
              onChange={(event) => setMonth(Number(event.target.value))}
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
            {loading ? (
              <span className="font-body text-body-sm text-on-surface-variant">
                월별 평가 현황을 확인하는 중...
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
                <Badge tone={summary.is_closed ? "error" : "info"}>
                  {summary.is_closed ? "마감됨" : "진행중"}
                </Badge>
              </>
            ) : (
              <span className="font-body text-body-sm text-on-surface-variant">
                선택한 월의 집계 정보를 불러오지 못했습니다.
              </span>
            )}
          </div>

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
              마감 확정 후에는 해당 월의 3학년 증빙 제출·재제출·심사 수정이 차단됩니다.
            </p>
          </div>
          <DialogFooter>
            <Button variant="text" size="compact" pill onClick={close}>
              닫기
            </Button>
            <Button
              variant="primary"
              size="md"
              pill
              type="submit"
              disabled={isSubmitting || Boolean(summary?.is_closed)}
              className="gap-gutter-sm"
            >
              <Icon name="lock" className="text-[18px]" />
              {isSubmitting ? "마감 중..." : summary?.is_closed ? "이미 마감됨" : `${month}월 마감 확정`}
            </Button>
          </DialogFooter>
        </fieldset>
      </form>
    </DialogFrame>
  );
}

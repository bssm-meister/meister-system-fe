"use client";

import { useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { RadioCard } from "@/components/ui/radio-card";
import {
  ApiError,
  downloadWithTicket,
  isOptimisticLockConflict,
  volunteerApi,
} from "@/lib/api";

export type VolunteerReviewData = {
  recordId?: number;
  version?: number;
  student: string;
  activity: string;
  date: string;
  /** 신청한 시간 */
  requested: number;
  /** 그 전까지 인정받은 시간 */
  accumulated: number;
  /** 처음에 채워 둘 인정 시간과 사유 */
  hours: number;
  reason: string;
  hasAttachment?: boolean;
  onSaved?: () => void;
  onConflict?: () => void;
};

const DAILY_LIMIT = 8;

const example: VolunteerReviewData = {
  student: "학생",
  activity: "봉사활동",
  date: "2026-11-15",
  requested: 2,
  accumulated: 0,
  hours: 2,
  reason: "",
};

export default function VolunteerReviewDialog() {
  const { close } = useDialog();
  const review = useDialogData<VolunteerReviewData>(example);
  const [decision, setDecision] = useState<"approve" | "reject">("approve");
  const [hours, setHours] = useState(String(review.hours));
  const [reviewComment, setReviewComment] = useState(review.reason ?? "");
  const [verifiedIsHoliday, setVerifiedIsHoliday] = useState(false);
  const [verifiedHasNoClasses, setVerifiedHasNoClasses] = useState(false);
  const [verifiedSpecialReason, setVerifiedSpecialReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isConflict, setIsConflict] = useState(false);
  const approving = decision === "approve";

  async function handleDownload() {
    if (!review.recordId || isDownloading) return;
    setError(null);
    setIsDownloading(true);
    try {
      await downloadWithTicket(
        () => volunteerApi.issueRecordDownloadTicket(review.recordId!),
        `volunteer_${review.recordId}`,
      );
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "확인서 파일을 열지 못했습니다.",
      );
    } finally {
      setIsDownloading(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    setError(null);
    setIsConflict(false);

    if (!review.recordId || !review.version) {
      setError("심사 대상 식별자 또는 버전 정보가 없습니다. 새로고침 후 다시 시도해 주세요.");
      return;
    }

    const trimmedComment = reviewComment.trim();
    if (!approving && !trimmedComment) {
      setError("반려 사유를 반드시 입력해 주세요.");
      return;
    }

    let parsedHours: number | undefined;
    if (approving) {
      parsedHours = Number(hours);
      if (
        !Number.isFinite(parsedHours) ||
        parsedHours <= 0 ||
        Math.round(parsedHours * 2) !== parsedHours * 2
      ) {
        setError("인정 시간은 0.5시간 단위의 양수로 입력해 주세요.");
        return;
      }
      if (parsedHours > DAILY_LIMIT) {
        setError(`1일 최대 인정 시간(${DAILY_LIMIT}시간)을 넘을 수 없습니다.`);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      await volunteerApi.reviewRecord(review.recordId, {
        status: approving ? "APPROVED" : "REJECTED",
        version: review.version,
        ...(approving ? { approved_hours: parsedHours } : {}),
        review_comment: trimmedComment || null,
        verified_is_holiday: verifiedIsHoliday,
        verified_has_no_classes: verifiedHasNoClasses,
        verified_special_reason: verifiedSpecialReason.trim() || null,
      });
      review.onSaved?.();
      close();
    } catch (err) {
      if (isOptimisticLockConflict(err)) {
        setIsConflict(true);
        setError("다른 사용자가 먼저 심사했습니다. 최신 목록을 불러온 뒤 다시 시도해 주세요.");
      } else {
        setError(
          err instanceof ApiError
            ? err.message
            : "봉사시간 심사 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="vol-review-title"
      describedBy="vol-review-desc"
      className="max-w-[720px]"
    >
      <DialogHeader
        titleId="vol-review-title"
        title="봉사시간 심사"
        descriptionId="vol-review-desc"
        description={`${review.student} · ${review.activity}`}
      />
      <form
        aria-busy={isSubmitting}
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-gutter-md"
      >
        {error ? (
          <div
            role="alert"
            className="flex flex-col gap-gutter-xs px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
          >
            <div className="flex items-start gap-gutter-sm">
              <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
              <span className="min-w-0 break-words">{error}</span>
            </div>
            {isConflict && review.onConflict ? (
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    review.onConflict?.();
                    close();
                  }}
                >
                  최신 내역 새로고침
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
        <fieldset disabled={isSubmitting} className="contents">
          <div className="grid md:grid-cols-12 gap-gutter-md">
            <div className="md:col-span-6 rounded-md bg-surface-container-low p-gutter-md flex flex-col justify-between gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <div className="w-9 h-9 rounded-sm bg-primary-soft text-primary flex items-center justify-center shrink-0">
                    <Icon name="description" className="text-[18px]" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-title text-title-md text-on-surface truncate">
                      {review.hasAttachment ? "봉사활동 증빙 확인서" : "첨부 확인서 없음"}
                    </div>
                    <div className="font-label text-label-md text-on-surface-variant tabular-nums">
                      {review.date}
                    </div>
                  </div>
                </div>
                {review.hasAttachment && review.recordId ? (
                  <button
                    type="button"
                    disabled={isDownloading}
                    onClick={() => void handleDownload()}
                    className="font-label text-label-md text-primary hover:underline shrink-0 whitespace-nowrap disabled:opacity-50"
                  >
                    {isDownloading ? "여는 중..." : "원본 열기"}
                  </button>
                ) : null}
              </div>
              <div className="max-md:hidden flex-1 min-h-[180px] flex flex-col items-center justify-center gap-gutter-sm p-gutter-md text-center">
                <Icon name="verified_user" className="text-[40px] text-primary" />
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-title text-title-md text-on-surface">{review.activity}</span>
                  <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                    {review.date} · 신청 {review.requested}시간 (기존 누적 {review.accumulated}시간)
                  </span>
                </div>
              </div>
            </div>
            <div className="md:col-span-6 flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="vol-review-hours"
                  className="font-label text-label-md text-on-surface"
                >
                  인정 시간 조정 (0.5h 단위)
                </label>
                <input
                  id="vol-review-hours"
                  name="hours"
                  type="number"
                  step="0.5"
                  min={0.5}
                  max={DAILY_LIMIT}
                  required={approving}
                  disabled={!approving}
                  value={hours}
                  onChange={(event) => setHours(event.target.value)}
                  className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:bg-surface-container-low disabled:text-on-surface-variant"
                />
              </div>
              {review.requested > DAILY_LIMIT ? (
                <div
                  role="alert"
                  className="rounded-md bg-warning-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm"
                >
                  <p className="font-body text-body-sm text-on-warning-container text-pretty tabular-nums">
                    1일 인정 상한({DAILY_LIMIT}시간)을 넘습니다
                  </p>
                </div>
              ) : null}
              <fieldset className="flex flex-col gap-gutter-xs">
                <legend className="font-label text-label-md text-on-surface mb-1">심사 판정</legend>
                <div className="grid grid-cols-2 gap-gutter-sm">
                  <RadioCard
                    name="decision"
                    value="approve"
                    label="승인"
                    checked={approving}
                    onChange={() => setDecision("approve")}
                  />
                  <RadioCard
                    name="decision"
                    value="reject"
                    label="반려"
                    checked={!approving}
                    onChange={() => setDecision("reject")}
                  />
                </div>
              </fieldset>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">
                  교사 확인 예외 인정 여부
                </span>
                <div className="flex flex-wrap items-center gap-gutter-md">
                  <label className="inline-flex items-center gap-gutter-xs font-body text-body-sm text-on-surface cursor-pointer">
                    <input
                      type="checkbox"
                      checked={verifiedIsHoliday}
                      onChange={(event) => setVerifiedIsHoliday(event.target.checked)}
                    />
                    휴일 확인
                  </label>
                  <label className="inline-flex items-center gap-gutter-xs font-body text-body-sm text-on-surface cursor-pointer">
                    <input
                      type="checkbox"
                      checked={verifiedHasNoClasses}
                      onChange={(event) => setVerifiedHasNoClasses(event.target.checked)}
                    />
                    수업 없음 확인
                  </label>
                </div>
                <input
                  id="vol-verified-reason"
                  type="text"
                  value={verifiedSpecialReason}
                  onChange={(event) => setVerifiedSpecialReason(event.target.value)}
                  placeholder="예외 인정 사유 확인 내용 (선택)"
                  className="w-full min-h-10 px-gutter-md py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="vol-review-reason"
                  className="font-label text-label-md text-on-surface"
                >
                  {approving ? "심사 의견 (선택)" : "반려 사유 (필수)"}
                </label>
                <input
                  id="vol-review-reason"
                  name="reason"
                  type="text"
                  required={!approving}
                  value={reviewComment}
                  onChange={(event) => setReviewComment(event.target.value)}
                  placeholder={approving ? "선택 입력" : "반려 사유를 적어 주세요"}
                  className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>
          </div>
        </fieldset>
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog disabled={isSubmitting}>
            취소
          </Button>
          <Button
            variant="primary"
            size="md"
            pill
            type="submit"
            disabled={isSubmitting}
            className="gap-gutter-sm"
          >
            <Icon name="check_circle" className="text-[18px]" />
            {isSubmitting ? "처리 중..." : approving ? "승인" : "반려"}
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

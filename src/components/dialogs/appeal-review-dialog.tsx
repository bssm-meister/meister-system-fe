"use client";

import { useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { RadioCard } from "@/components/ui/radio-card";
import { isOptimisticLockConflict, parseNormalizedNumber, submissionsApi } from "@/lib/api";

export type AppealReviewData = {
  submissionId?: number;
  version?: number;
  student: string;
  title: string;
  area: string;
  receivedAt: string;
  reason: string;
  score: number;
  suggested: number;
  max: number;
  comment?: string;
  onSaved?: () => void | Promise<void>;
  onConflict?: () => void | Promise<void>;
};

const fallback: AppealReviewData = {
  student: "학생",
  title: "이의신청",
  area: "인증 영역",
  receivedAt: "—",
  reason: "",
  score: 0,
  suggested: 0,
  max: 100,
};

export default function AppealReviewDialog() {
  const data = useDialogData<AppealReviewData>(fallback);
  const { close } = useDialog();
  const [accepted, setAccepted] = useState(true);
  const [finalScore, setFinalScore] = useState(String(data.suggested ?? data.score ?? 0));
  const [comment, setComment] = useState(data.comment ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!data.submissionId || !data.version) {
      setError("심사 대상 제출 ID 또는 버전 정보가 없습니다.");
      return;
    }
    const trimmedComment = comment.trim();
    if (!trimmedComment) {
      setError("심사 의견은 필수입니다.");
      return;
    }

    let parsedScore: number | null = null;
    if (accepted) {
      parsedScore = parseNormalizedNumber(finalScore);
      if (parsedScore === null || parsedScore < 0 || parsedScore > 999.99) {
        setError("최종 점수는 0 ~ 999.99 범위의 숫자여야 합니다.");
        return;
      }
    }

    setIsSubmitting(true);
    setError(null);
    try {
      // BE AppealReview: final_score는 인용(ACCEPTED) 시에만 전달한다.
      await submissionsApi.reviewAppeal(data.submissionId, {
        decision: accepted ? "ACCEPTED" : "REJECTED",
        ...(accepted ? { final_score: parsedScore } : {}),
        review_comment: trimmedComment,
        version: data.version,
      });
      await data.onSaved?.();
      close();
    } catch (err) {
      if (isOptimisticLockConflict(err)) {
        setError("이의신청 상태가 이미 변경되었습니다. 새로고침 후 다시 확인해 주세요.");
        await data.onConflict?.();
      } else {
        setError(err instanceof Error ? err.message : "이의신청 심사 중 오류가 발생했습니다.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="appeal-dialog-title"
      describedBy="appeal-dialog-desc"
      className="max-w-[600px]"
    >
      <DialogHeader
        titleId="appeal-dialog-title"
        title="이의신청 심사"
        descriptionId="appeal-dialog-desc"
        description={
          <>
            {data.student} · {data.title}
          </>
        }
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
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <Badge tone="appeal" className="whitespace-nowrap">
              이의신청
            </Badge>
            <span className="font-label text-label-md text-on-surface-variant tabular-nums">
              {data.receivedAt} 접수 · {data.area}
            </span>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">학생 이의 사유</span>
            <div className="pb-gutter-md border-b border-outline-variant/40">
              <p className="font-body text-body-md text-on-surface text-pretty tabular-nums">
                {data.reason || "사유가 기록되어 있지 않습니다."}
              </p>
            </div>
          </div>
          <div className="rounded-md bg-surface-container-low px-gutter-md py-gutter-sm grid grid-cols-2 gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-on-surface-variant">
                현재 인정 점수
              </span>
              <span className="font-title text-title-md text-on-surface tabular-nums">
                {data.score}점
              </span>
            </div>
            <div className="flex items-center justify-between gap-gutter-sm border-l border-outline-variant/40 pl-gutter-md">
              <span className="font-label text-label-md text-on-surface-variant">
                권장 점수
              </span>
              <span className="font-title text-title-md text-primary tabular-nums">
                {data.suggested}점
              </span>
            </div>
          </div>
          <fieldset className="flex flex-col gap-gutter-xs">
            <legend className="font-label text-label-md text-on-surface mb-1">심사 판정</legend>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <RadioCard
                name="decision"
                value="ACCEPTED"
                label="인용 · 점수 변경"
                checked={accepted}
                onChange={() => setAccepted(true)}
              />
              <RadioCard
                name="decision"
                value="REJECTED"
                label="기각 · 현재 점수 유지"
                checked={!accepted}
                onChange={() => setAccepted(false)}
              />
            </div>
          </fieldset>
          {accepted ? (
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="appeal-confirmed-score"
                className="font-label text-label-md text-on-surface"
              >
                확정 점수 (필수)
              </label>
              <div className="flex items-center gap-gutter-md">
                <input
                  id="appeal-confirmed-score"
                  name="final_score"
                  type="number"
                  min={0}
                  max={data.max > 0 ? data.max : 999.99}
                  step="0.01"
                  required
                  value={finalScore}
                  onChange={(event) => setFinalScore(event.target.value)}
                  className="w-32 min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 transition-colors duration-state-change"
                />
                <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                  권장 {data.suggested}점 · 항목 최대 {data.max}점
                </span>
              </div>
            </div>
          ) : null}
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="appeal-comment" className="font-label text-label-md text-on-surface">
              심사 의견 (필수)
            </label>
            <input
              id="appeal-comment"
              name="review_comment"
              type="text"
              required
              maxLength={5000}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="판정 근거를 입력하세요"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 transition-colors duration-state-change"
            />
          </div>
          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
              <Icon name="check_circle" className="text-[18px]" />
              {isSubmitting ? "처리 중..." : "심사 확정"}
            </Button>
          </DialogFooter>
        </fieldset>
      </form>
    </DialogFrame>
  );
}

"use client";

import { useState } from "react";
import { formatKstDate, formatScore } from "@/lib/certification";
import { checkScore, SCORE_LIMIT } from "@/app/teacher/evidence/scores";
import {
  latestAppeal,
  submissionTitle,
  type SubmissionItem,
} from "@/app/teacher/evidence/submissions";
import { Field, fieldClass, FormError } from "@/app/teacher/form-parts";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { RadioCard } from "@/components/ui/radio-card";
import {
  ApiError,
  isOptimisticLockConflict,
  parseNormalizedNumber,
  submissionsApi,
} from "@/lib/api";
import type { SubmissionDetailView } from "@/lib/api/endpoints/submissions";
import { notifyDataChanged } from "@/lib/data-events";

export type AppealReviewData = {
  submission: SubmissionItem;
  detail: SubmissionDetailView;
  /** 인증 기준에 적힌 항목 만점. 모르면 null */
  maxScore: number | null;
  /** 심사를 마쳤을 때 연 화면에 알릴 말을 넘긴다. */
  onDone: (message: string) => void;
};

export default function AppealReviewDialog() {
  const data = useDialogData<AppealReviewData | null>(null);
  return data ? <AppealDialog {...data} /> : null;
}

function AppealDialog({ submission, detail, maxScore, onDone }: AppealReviewData) {
  const { close } = useDialog();
  const [accepted, setAccepted] = useState(true);
  const [score, setScore] = useState("");
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isConflict, setIsConflict] = useState(false);

  const appeal = latestAppeal(detail);
  const title = submissionTitle(submission);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isSubmitting) return;
    const scoreProblem = accepted ? checkScore(score, maxScore) : null;
    if (scoreProblem) {
      setError(scoreProblem);
      return;
    }
    const trimmed = comment.trim();
    if (!trimmed) {
      setError("심사 의견을 적어 주세요.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const value = parseNormalizedNumber(score);
      // 최종 점수는 인용할 때만 보낸다.
      await submissionsApi.reviewAppeal(submission.submission_id, {
        decision: accepted ? "ACCEPTED" : "REJECTED",
        ...(accepted ? { final_score: value } : {}),
        review_comment: trimmed,
        version: detail.version,
      });
      notifyDataChanged("submissions");
      const target = `${submission.student_name} 학생의 ‘${title}’ 이의신청`;
      onDone(accepted ? `${target}을 인용해 ${value}점으로 확정했습니다.` : `${target}을 기각했습니다.`);
      close();
    } catch (err) {
      setIsConflict(isOptimisticLockConflict(err));
      setError(err instanceof ApiError ? err.message : "이의신청 심사 결과를 저장하지 못했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="appeal-dialog-title"
      describedBy="appeal-dialog-desc"
      busy={isSubmitting}
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="appeal-dialog-title"
        title="이의신청 심사"
        descriptionId="appeal-dialog-desc"
        description={`${submission.student_name} · ${title}`}
      />
      <form
        aria-busy={isSubmitting}
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-gutter-md"
      >
        {error ? (
          <FormError message={error}>
            {isConflict ? (
              <Button
                variant="secondary"
                size="sm"
                label="md"
                onClick={() => {
                  notifyDataChanged("submissions");
                  close();
                }}
              >
                닫고 목록 새로고침
              </Button>
            ) : null}
          </FormError>
        ) : null}
        <fieldset disabled={isSubmitting} className="contents">
          <section className="flex flex-col gap-gutter-xs">
            <h2 className="font-label text-label-md text-on-surface-variant tabular-nums">
              학생이 적은 이의신청 사유
              {appeal ? ` (${formatKstDate(appeal.created_at)} 접수)` : ""}
            </h2>
            <p className="font-body text-body-md text-on-surface whitespace-pre-wrap break-words">
              {appeal?.comment || "기록된 사유가 없습니다."}
            </p>
          </section>
          <dl className="rounded-md bg-surface-container-lowest px-gutter-md py-gutter-sm flex flex-wrap gap-x-gutter-lg gap-y-gutter-xs tabular-nums">
            <div className="flex items-baseline gap-gutter-sm">
              <dt className="font-label text-label-md text-on-surface-variant">현재 인정 점수</dt>
              <dd className="font-title text-title-md text-on-surface">
                {detail.granted_score === null ? "없음" : formatScore(detail.granted_score)}
              </dd>
            </div>
            {maxScore !== null ? (
              <div className="flex items-baseline gap-gutter-sm">
                <dt className="font-label text-label-md text-on-surface-variant">항목 만점</dt>
                <dd className="font-title text-title-md text-on-surface">{formatScore(maxScore)}</dd>
              </div>
            ) : null}
          </dl>
          <fieldset className="flex flex-col gap-gutter-xs">
            <legend className="font-label text-label-md text-on-surface mb-1">심사 판정</legend>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <RadioCard
                name="decision"
                value="ACCEPTED"
                label="인용"
                checked={accepted}
                onChange={() => setAccepted(true)}
              />
              <RadioCard
                name="decision"
                value="REJECTED"
                label="기각"
                checked={!accepted}
                onChange={() => setAccepted(false)}
              />
            </div>
          </fieldset>
          {accepted ? (
            <Field
              label={maxScore === null ? "확정 점수 (필수)" : `확정 점수 (필수, 최대 ${maxScore}점)`}
              htmlFor="appeal-score"
            >
              <input
                id="appeal-score"
                type="number"
                inputMode="decimal"
                min={0}
                max={maxScore ?? SCORE_LIMIT}
                step="0.01"
                required
                value={score}
                onChange={(event) => setScore(event.target.value)}
                className={fieldClass}
              />
            </Field>
          ) : null}
          <Field label="심사 의견 (필수)" htmlFor="appeal-comment">
            <textarea
              id="appeal-comment"
              rows={3}
              required
              maxLength={5000}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="학생이 볼 판정 이유를 적어 주세요."
              className={fieldClass}
            />
          </Field>
        </fieldset>
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button size="md" pill type="submit" disabled={isSubmitting} className="gap-gutter-sm">
            <Icon name="check_circle" className="text-[18px]" />
            {isSubmitting ? "저장 중..." : accepted ? "인용하고 점수 확정" : "이의신청 기각"}
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

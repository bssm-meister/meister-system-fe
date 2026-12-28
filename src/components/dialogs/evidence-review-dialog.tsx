"use client";

import { useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { RadioCard } from "@/components/ui/radio-card";
import {
  aiApi,
  apiPatch,
  downloadWithTicket,
  isOptimisticLockConflict,
  parseNormalizedNumber,
  submissionsApi,
} from "@/lib/api";
import type { ReviewDraftResult } from "@/lib/api/endpoints/ai";

export type EvidenceReviewData = {
  submissionId?: number;
  version?: number;
  student: string;
  title: string;
  area: string;
  suggested: number;
  file: { name: string; size?: string };
  aiNote?: string;
  onSaved?: () => void | Promise<void>;
  onConflict?: () => void | Promise<void>;
};

const fallback: EvidenceReviewData = {
  student: "학생",
  title: "증빙 자료",
  area: "인증 영역",
  suggested: 0,
  file: { name: "첨부파일" },
};

const decisions = [
  { value: "approve", label: "승인" },
  { value: "reject", label: "반려" },
  { value: "resubmit", label: "재제출 요청" },
] as const;

type DecisionValue = (typeof decisions)[number]["value"];

export default function EvidenceReviewDialog() {
  const data = useDialogData<EvidenceReviewData>(fallback);
  const { close } = useDialog();
  const [decision, setDecision] = useState<DecisionValue>("approve");
  const [score, setScore] = useState(String(data.suggested ?? 0));
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDrafting, setIsDrafting] = useState(false);
  const [draftHint, setDraftHint] = useState<ReviewDraftResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  async function handleAiDraft() {
    if (!data.submissionId || isDrafting) return;
    setIsDrafting(true);
    setError(null);
    try {
      const draft = await aiApi.teacherReviewDraft({ submission_id: data.submissionId });
      setDraftHint(draft);
      if (draft.teacher_comment_draft) {
        setComment(draft.teacher_comment_draft);
      }
      if (decision === "approve" && typeof draft.recommended_score === "number") {
        setScore(String(draft.recommended_score));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI 심사의견 초안 생성에 실패했습니다.");
    } finally {
      setIsDrafting(false);
    }
  }

  const requiresComment = decision === "reject" || decision === "resubmit";
  const decisionLabel = decisions.find(({ value }) => value === decision)!.label;

  async function handleDownload() {
    if (!data.submissionId) return;
    setDownloadError(null);
    try {
      await downloadWithTicket(
        () => submissionsApi.issueDownloadTicket(data.submissionId!),
        data.file.name,
      );
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : "첨부파일을 열지 못했습니다.");
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!data.submissionId || !data.version) {
      setError("심사 대상 제출 ID 또는 버전 정보가 없습니다.");
      return;
    }
    const trimmedComment = comment.trim();
    if (requiresComment && trimmedComment.length < 1) {
      setError("반려 또는 재제출 요청 시 사유(코멘트)는 필수입니다.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      if (decision === "approve") {
        const parsedScore = parseNormalizedNumber(score);
        if (parsedScore === null || parsedScore < 0 || parsedScore > 999.99) {
          setError("인정 점수는 0 ~ 999.99 범위의 숫자여야 합니다.");
          setIsSubmitting(false);
          return;
        }
        // BE SubmissionApproval: { score, comment?, version }
        await apiPatch(`/submissions/${data.submissionId}/approve`, {
          score: parsedScore,
          comment: trimmedComment || null,
          version: data.version,
        });
      } else {
        // BE SubmissionRejection: { status_code: 4 | 5, comment (min_length=1), version }
        await apiPatch(`/submissions/${data.submissionId}/reject`, {
          status_code: decision === "reject" ? 4 : 5,
          comment: trimmedComment,
          version: data.version,
        });
      }
      await data.onSaved?.();
      close();
    } catch (err) {
      if (isOptimisticLockConflict(err)) {
        setError(
          "다른 사용자가 이 증빙을 먼저 수정했습니다. 최신 상태로 다시 불러온 후 재시도해 주세요.",
        );
        await data.onConflict?.();
      } else {
        setError(err instanceof Error ? err.message : "심사 처리 중 오류가 발생했습니다.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="teacher-review-title"
      describedBy="teacher-review-desc"
      className="max-w-[760px]"
    >
      <DialogHeader
        titleId="teacher-review-title"
        title="교사 승인 · 반려"
        descriptionId="teacher-review-desc"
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
          <div className="grid md:grid-cols-12 gap-gutter-md">
            <div className="md:col-span-6 rounded-md bg-surface-container-low p-gutter-md flex flex-col justify-between gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <div className="w-9 h-9 rounded-sm bg-primary-soft text-primary flex items-center justify-center shrink-0">
                    <Icon name="description" className="text-[18px]" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-title text-title-md text-on-surface truncate">
                      {data.file.name}
                    </div>
                    <div className="font-label text-label-md text-on-surface-variant tabular-nums">
                      {data.file.size ? `${data.file.size} · ` : ""}일회용 티켓 다운로드
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!data.submissionId}
                  onClick={() => void handleDownload()}
                  className="font-label text-label-md text-primary hover:underline shrink-0 whitespace-nowrap disabled:opacity-50"
                >
                  원본 열기
                </button>
              </div>
              {downloadError ? (
                <p role="alert" className="font-body text-body-sm text-error">
                  {downloadError}
                </p>
              ) : null}
              <div className="max-md:hidden flex-1 min-h-[180px] flex flex-col items-center justify-center gap-gutter-sm p-gutter-md text-center">
                <Icon name="picture_as_pdf" className="text-[40px] text-primary" />
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-title text-title-md text-on-surface">
                    {data.title} 문서 미리보기
                  </span>
                </div>
              </div>
            </div>
            <div className="md:col-span-6 flex flex-col gap-gutter-md">
              <div className="pb-gutter-md border-b border-outline-variant/40 grid grid-cols-2 gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface-variant">영역</span>
                  <span className="font-title text-title-md text-on-surface">{data.area}</span>
                </div>
                <div className="flex flex-col gap-gutter-xs border-l border-outline-variant/40 pl-gutter-md">
                  <span className="font-label text-label-md text-on-surface-variant">권장 점수</span>
                  <span className="font-title text-title-md text-primary tabular-nums">
                    {data.suggested}
                  </span>
                </div>
              </div>
              {decision === "approve" ? (
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="teacher-review-score"
                    className="font-label text-label-md text-on-surface"
                  >
                    인정 점수
                  </label>
                  <input
                    id="teacher-review-score"
                    name="score"
                    type="number"
                    min={0}
                    max={999.99}
                    step="0.01"
                    required
                    value={score}
                    onChange={(event) => setScore(event.target.value)}
                    className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 transition-colors duration-state-change"
                  />
                </div>
              ) : null}
              {data.aiNote ? (
                <div
                  role="note"
                  className="rounded-md bg-info-container p-gutter-md flex items-start gap-gutter-sm"
                >
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-on-info-container">
                      심사 참고
                    </span>
                    <p className="font-body text-body-sm text-on-info-container text-pretty tabular-nums">
                      {data.aiNote}
                    </p>
                  </div>
                </div>
              ) : null}
              <fieldset className="flex flex-col gap-gutter-xs">
                <legend className="font-label text-label-md text-on-surface mb-1">심사 판정</legend>
                <div className="grid grid-cols-3 gap-gutter-xs">
                  {decisions.map(({ value, label }) => (
                    <RadioCard
                      key={value}
                      name="decision"
                      value={value}
                      label={label}
                      size="sm"
                      className="not-has-checked:bg-surface-container-lowest!"
                      checked={value === decision}
                      onChange={() => {
                        setDecision(value);
                        setError(null);
                      }}
                    />
                  ))}
                </div>
              </fieldset>
              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <label
                    htmlFor="teacher-review-comment"
                    className="font-label text-label-md text-on-surface"
                  >
                    심사 코멘트 {requiresComment ? "(필수)" : "(선택)"}
                  </label>
                  <button
                    type="button"
                    disabled={!data.submissionId || isDrafting || isSubmitting}
                    onClick={() => void handleAiDraft()}
                    className="inline-flex items-center gap-1 font-label text-label-sm text-primary hover:underline disabled:opacity-50"
                  >
                    <Icon name="auto_awesome" className="text-[16px]" />
                    {isDrafting ? "초안 생성 중..." : "AI 심사의견 초안"}
                  </button>
                </div>
                {draftHint ? (
                  <div
                    role="note"
                    className="rounded-md bg-info-container/70 px-gutter-sm py-gutter-xs flex flex-col gap-0.5 text-on-info-container"
                  >
                    <div className="flex items-center gap-gutter-xs font-label text-label-sm tabular-nums">
                      <Badge tone="info" size="sm">
                        권장 점수 {draftHint.recommended_score}점
                      </Badge>
                      <span>{draftHint.recommended_status}</span>
                    </div>
                    {draftHint.guideline_summary ? (
                      <p className="font-body text-body-sm text-pretty">
                        {draftHint.guideline_summary}
                      </p>
                    ) : null}
                  </div>
                ) : null}
                <textarea
                  id="teacher-review-comment"
                  name="comment"
                  rows={2}
                  required={requiresComment}
                  maxLength={5000}
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  placeholder={
                    requiresComment
                      ? "반려 또는 보완 요청 사유를 구체적으로 입력하세요."
                      : "승인 의견을 입력하세요 (선택)."
                  }
                  className="w-full px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
              <Icon name="check_circle" className="text-[18px]" />
              <span className="font-label text-label-lg tabular-nums">
                {isSubmitting
                  ? "처리 중..."
                  : decision === "approve"
                    ? `승인 · ${score || 0}점 인정`
                    : decisionLabel}
              </span>
            </Button>
          </DialogFooter>
        </fieldset>
      </form>
    </DialogFrame>
  );
}

"use client";

import { useState } from "react";
import { formatKstDate, submissionStatusTone } from "@/app/student/certification";
import type { AppealReviewData } from "@/components/dialogs/appeal-review-dialog";
import { useDialog } from "@/components/dialogs/dialog-provider";
import type { EvidenceReviewData } from "@/components/dialogs/evidence-review-dialog";
import { SidePanel } from "@/components/shell/page-layout";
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
import type { SubmissionDetailView } from "@/lib/api/endpoints/submissions";
import { isAppealSubmission, isPendingSubmission, type SubmissionItem } from "./submissions";

const decisions = [
  { value: "approve", label: "승인" },
  { value: "reject", label: "반려" },
  { value: "resubmit", label: "재제출 요청" },
] as const;

type DecisionValue = (typeof decisions)[number]["value"];

type ReviewPanelProps = {
  submission: SubmissionItem;
  detail: SubmissionDetailView | null;
  onSaved: () => void | Promise<void>;
  ref?: React.Ref<HTMLElement>;
};

/** 고른 증빙을 확인하고 점수·판정·코멘트(필수)와 낙관적 락(version)을 함께 전송한다. */
export function ReviewPanel({ submission, detail, onSaved, ref }: ReviewPanelProps) {
  const { open } = useDialog();
  const [decision, setDecision] = useState<DecisionValue>("approve");
  const [score, setScore] = useState(String(submission.granted_score ?? 0));
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDrafting, setIsDrafting] = useState(false);
  const [draftHint, setDraftHint] = useState<ReviewDraftResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  async function handleAiDraft() {
    if (isDrafting) return;
    setIsDrafting(true);
    setError(null);
    try {
      const draft = await aiApi.teacherReviewDraft({ submission_id: submission.submission_id });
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

  const pending = isPendingSubmission(submission.status_code);
  const appeal = isAppealSubmission(submission.status_code);
  const requiresComment = decision === "reject" || decision === "resubmit";
  const currentVersion = detail?.version ?? submission.version;
  const title = detail?.detail ?? submission.detail ?? submission.item_name ?? `#${submission.submission_id}`;
  const fileName = detail?.original_filename ?? "첨부파일 없음";

  async function handleDownload() {
    setDownloadError(null);
    try {
      await downloadWithTicket(
        () => submissionsApi.issueDownloadTicket(submission.submission_id),
        detail?.original_filename ?? undefined,
      );
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : "첨부파일을 다운로드하지 못했습니다.");
    }
  }

  function openPreview() {
    const data: EvidenceReviewData = {
      submissionId: submission.submission_id,
      version: currentVersion,
      student: submission.student_name,
      title,
      area: submission.area_name,
      suggested: submission.granted_score ?? 0,
      file: { name: fileName },
      onSaved,
      onConflict: onSaved,
    };
    open("evidence-review", { data });
  }

  function openAppeal() {
    const data: AppealReviewData = {
      submissionId: submission.submission_id,
      version: currentVersion,
      student: submission.student_name,
      title,
      area: `${submission.area_name} / ${submission.item_name ?? "—"}`,
      receivedAt: formatKstDate(submission.created_at),
      reason: detail?.logs.find((l) => l.action_type.includes("APPEAL"))?.comment ?? "",
      score: submission.granted_score ?? 0,
      suggested: submission.granted_score ?? 0,
      max: 999.99,
      onSaved,
      onConflict: onSaved,
    };
    open("appeal-review", { data });
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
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
          setError("인정 점수는 0 ~ 999.99 범위여야 합니다.");
          setIsSubmitting(false);
          return;
        }
        // BE SubmissionApproval: { score, comment?, version }
        await apiPatch(`/submissions/${submission.submission_id}/approve`, {
          score: parsedScore,
          comment: trimmedComment || null,
          version: currentVersion,
        });
      } else {
        // BE SubmissionRejection: { status_code: 4 | 5, comment (min_length=1), version }
        await apiPatch(`/submissions/${submission.submission_id}/reject`, {
          status_code: decision === "reject" ? 4 : 5,
          comment: trimmedComment,
          version: currentVersion,
        });
      }
      setComment("");
      await onSaved();
    } catch (err) {
      if (isOptimisticLockConflict(err)) {
        setError("다른 사용자가 이 증빙을 먼저 수정했습니다. 최신 정보를 다시 불러옵니다.");
        await onSaved();
      } else {
        setError(err instanceof Error ? err.message : "심사 처리 중 오류가 발생했습니다.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <SidePanel ref={ref} label="증빙 심사 상세 패널" className="lg:w-[380px]">
      <form
        id="review-form"
        aria-busy={isSubmitting}
        className="flex flex-col gap-gutter-md lg:gap-gutter-lg"
        onSubmit={handleSubmit}
      >
        <div className="flex items-start justify-between gap-gutter-sm pb-gutter-xs lg:pb-gutter-md border-b border-outline-variant/40">
          <div className="flex flex-col gap-gutter-xs min-w-0">
            <span className="font-label text-label-md text-primary lg:text-on-surface-variant">
              증빙 심사 · v{currentVersion}
            </span>
            <h2 className="font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface text-balance">
              {submission.student_name} · {title}
            </h2>
          </div>
          <Badge tone={submissionStatusTone(submission.status_code, submission.status)}>
            {submission.status}
          </Badge>
        </div>

        {error ? (
          <div
            role="alert"
            className="rounded-md bg-error-container text-error p-gutter-sm font-body text-body-sm"
          >
            {error}
          </div>
        ) : null}

        <div className="rounded-sm lg:rounded-lg bg-surface-container-low p-gutter-sm lg:p-gutter-md flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm min-w-0">
              <div className="w-8 h-8 rounded-sm bg-primary-soft text-primary flex items-center justify-center shrink-0">
                <Icon name="description" className="text-[18px]" />
              </div>
              <div className="min-w-0">
                <div className="font-body text-body-md text-on-surface truncate">{fileName}</div>
              </div>
            </div>
            <div className="flex items-center gap-gutter-xs shrink-0">
              {detail?.file_path ? (
                <button
                  type="button"
                  onClick={() => void handleDownload()}
                  className="font-label text-label-md text-primary hover:underline"
                >
                  다운로드
                </button>
              ) : null}
              {pending ? (
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={openPreview}
                  className="font-label text-label-md text-primary hover:underline"
                >
                  크게 보기
                </button>
              ) : null}
            </div>
          </div>
          {downloadError ? (
            <p role="alert" className="font-body text-body-sm text-error">
              {downloadError}
            </p>
          ) : null}
          {detail?.link_url ? (
            <a
              href={detail.link_url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-label text-label-md text-primary hover:underline"
            >
              증빙 링크 열기
            </a>
          ) : null}
        </div>

        {pending ? (
          <fieldset disabled={isSubmitting} className="contents">
            {decision === "approve" ? (
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="review-score" className="font-label text-label-md text-on-surface">
                  인정 점수
                </label>
                <input
                  id="review-score"
                  type="number"
                  min={0}
                  max={999.99}
                  step="0.01"
                  required
                  value={score}
                  onChange={(event) => setScore(event.target.value)}
                  className="w-32 px-gutter-md py-gutter-sm min-h-10 rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums"
                />
              </div>
            ) : null}

            <fieldset className="flex flex-col gap-gutter-xs">
              <legend className="font-label text-label-md text-on-surface mb-1">심사 판정</legend>
              <div className="grid grid-cols-3 gap-gutter-xs">
                {decisions.map((item) => (
                  <RadioCard
                    key={item.value}
                    name="panel-decision"
                    value={item.value}
                    label={item.label}
                    size="sm"
                    checked={item.value === decision}
                    onChange={() => {
                      setDecision(item.value);
                      setError(null);
                    }}
                  />
                ))}
              </div>
            </fieldset>

            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-gutter-sm">
                <label htmlFor="review-comment" className="font-label text-label-md text-on-surface">
                  심사 코멘트 {requiresComment ? "(필수)" : "(선택)"}
                </label>
                <button
                  type="button"
                  disabled={isDrafting || isSubmitting}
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
                    <p className="font-body text-body-sm text-pretty">{draftHint.guideline_summary}</p>
                  ) : null}
                </div>
              ) : null}
              <textarea
                id="review-comment"
                rows={3}
                required={requiresComment}
                maxLength={5000}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder={
                  requiresComment
                    ? "반려 또는 보완 요청 사유를 입력하세요."
                    : "승인 의견을 입력하세요 (선택)."
                }
                className="w-full px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface resize-none"
              />
            </div>

            <Button type="submit" size="compact" className="w-full gap-gutter-xs">
              <Icon name="check" className="text-[18px]" />
              {isSubmitting
                ? "처리 중..."
                : decision === "approve"
                  ? `${score || 0}점 승인`
                  : decision === "reject"
                    ? "반려 처리"
                    : "재제출 요청"}
            </Button>
          </fieldset>
        ) : (
          <dl className="grid grid-cols-2 gap-gutter-sm rounded-md bg-surface-container-low p-gutter-md">
            <div>
              <dt className="font-label text-label-md text-on-surface-variant">인정 점수</dt>
              <dd className="font-title text-title-md text-on-surface tabular-nums">
                {submission.granted_score == null ? "—" : `${submission.granted_score}점`}
              </dd>
            </div>
            <div>
              <dt className="font-label text-label-md text-on-surface-variant">단계</dt>
              <dd className="font-label text-label-md text-on-surface">
                {submission.approval_stage}
              </dd>
            </div>
          </dl>
        )}

        {appeal ? (
          <Button size="compact" onClick={openAppeal} className="w-full gap-gutter-xs">
            <Icon name="gavel" className="text-[18px]" />
            이의신청 심사
          </Button>
        ) : null}
      </form>
    </SidePanel>
  );
}

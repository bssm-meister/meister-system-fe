"use client";

import { useId, useState } from "react";
import {
  getFixedScoreValue,
  getLookupTableOptions,
  toScoringTypeCode,
} from "@/app/admin/criteria/areas";
import { formatKstDate, formatScore, submissionStatusTone } from "@/lib/certification";
import { ErrorNotice } from "@/components/ui/error-notice";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";
import type { AppealReviewData } from "@/components/dialogs/appeal-review-dialog";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { RadioCard } from "@/components/ui/radio-card";
import {
  aiApi,
  ApiError,
  downloadWithTicket,
  isOptimisticLockConflict,
  parseNormalizedNumber,
  submissionsApi,
} from "@/lib/api";
import type { ReviewDraftResult } from "@/lib/api/endpoints/ai";
import type { SubmissionDetailView } from "@/lib/api/endpoints/submissions";
import { notifyDataChanged } from "@/lib/data-events";
import { Field, fieldClass, FormError } from "../form-parts";
import { checkScore, SCORE_LIMIT, type CriteriaItemScoreMeta, type useMaxScores } from "./scores";
import {
  isAppeal,
  isPending,
  latestAppeal,
  submissionTitle,
  type SubmissionItem,
} from "./submissions";

const decisions = [
  { value: "approve", label: "승인" },
  { value: "reject", label: "반려" },
  { value: "resubmit", label: "보완 요청" },
] as const;

type Decision = (typeof decisions)[number]["value"];

type DetailWithScoring = SubmissionDetailView & {
  scoring_type?: number | string | null;
  rule_config?: Record<string, unknown> | null;
  achieved_value?: string | null;
};

function resolveItemMeta(
  detail: SubmissionDetailView | null,
  maxScores: ReturnType<typeof useMaxScores>,
): CriteriaItemScoreMeta | null {
  if (!detail) return null;
  const fallback = maxScores.ofItemMeta(detail.item_id);
  const ext = detail as DetailWithScoring;
  const scoringType =
    ext.scoring_type !== undefined && ext.scoring_type !== null
      ? toScoringTypeCode(ext.scoring_type)
      : (fallback?.scoringType ?? null);
  const ruleConfig = ext.rule_config ?? fallback?.ruleConfig ?? null;
  const maxScore = fallback?.maxScore ?? maxScores.ofItem(detail.item_id);
  if (scoringType === null) return null;
  return { maxScore, scoringType, ruleConfig };
}

type SubmissionReviewProps = {
  submission: SubmissionItem;
  maxScores: ReturnType<typeof useMaxScores>;
  /** 심사를 마쳤을 때 화면에 알릴 말을 넘긴다. */
  onDone: (message: string) => void;
  onBusyChange?: (busy: boolean) => void;
};

/**
 * 증빙 하나의 내용과 심사 폼. 데스크톱의 옆 패널과 모바일의 다이얼로그가 함께 쓴다.
 * 상태와 버전은 목록이 아니라 방금 불러온 상세의 값을 쓰고, 상세를 받기 전에는 판정할 수 없다.
 */
export function SubmissionReview({
  submission,
  maxScores,
  onDone,
  onBusyChange,
}: SubmissionReviewProps) {
  const { open } = useDialog();
  const { data: detail, error: loadError, isLoading, reload } = useKeyedLoad(
    `submission:${submission.submission_id}:${submission.version}`,
    () => submissionsApi.detail(submission.submission_id),
  );
  const [notice, setNotice] = useState<string | null>(null);

  const statusCode = detail?.status_code ?? submission.status_code;
  const status = detail?.status ?? submission.status;
  const score = detail ? detail.granted_score : submission.granted_score;
  const itemMeta = resolveItemMeta(detail, maxScores);
  const maxScore = itemMeta?.maxScore ?? (detail ? maxScores.ofItem(detail.item_id) : null);
  const appeal = detail && isAppeal(statusCode) ? latestAppeal(detail) : undefined;

  function openAppeal() {
    if (!detail) return;
    const data: AppealReviewData = { submission, detail, maxScore, onDone };
    open("appeal-review", { data });
  }

  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="flex flex-wrap items-center gap-gutter-xs">
        <Badge tone={submissionStatusTone(statusCode, status)}>{status}</Badge>
        <span className="font-label text-label-md text-on-surface-variant">
          {submission.area_name} · {submission.item_name ?? "항목 미지정"}
        </span>
      </div>

      {notice ? <FormError message={notice} /> : null}
      {loadError ? <ErrorNotice onRetry={reload}>{loadError}</ErrorNotice> : null}

      <dl className="grid grid-cols-2 gap-gutter-sm rounded-md bg-surface-container-low p-gutter-md">
        <Fact label="활동일">{formatKstDate(detail?.activity_date ?? submission.activity_date)}</Fact>
        <Fact label="제출일">{formatKstDate(submission.created_at)}</Fact>
        {score != null ? <Fact label="현재 인정 점수">{formatScore(score)}</Fact> : null}
        {maxScore !== null ? <Fact label="항목 만점">{formatScore(maxScore)}</Fact> : null}
      </dl>

      {isLoading ? (
        <p role="status" className="font-body text-body-sm text-on-surface-variant">
          설명과 첨부파일을 불러오는 중...
        </p>
      ) : detail ? (
        <>
          {isAppeal(statusCode) ? (
            <TextBlock
              title={
                appeal ? `이의신청 사유 (${formatKstDate(appeal.created_at)} 접수)` : "이의신청 사유"
              }
            >
              {appeal?.comment || "기록된 사유가 없습니다."}
            </TextBlock>
          ) : null}
          <TextBlock title="학생이 적은 설명">
            {detail.description || "적은 설명이 없습니다."}
          </TextBlock>
          <Attachments detail={detail} />
          {detail.teacher_comment ? (
            <TextBlock title="지난 심사 의견">{detail.teacher_comment}</TextBlock>
          ) : null}
        </>
      ) : null}

      {isPending(statusCode) ? (
        <DecisionForm
          submission={submission}
          detail={detail}
          maxScore={maxScore}
          itemMeta={itemMeta}
          onBusyChange={onBusyChange}
          onDone={onDone}
          onConflict={(message) => {
            setNotice(message);
            reload();
          }}
        />
      ) : isAppeal(statusCode) ? (
        <Button size="compact" disabled={!detail} onClick={openAppeal} className="w-full gap-gutter-xs">
          <Icon name="gavel" className="text-[18px]" />
          이의신청 심사
        </Button>
      ) : detail && statusCode === 3 && detail.approval_stage === "TEACHER_CONFIRMED" ? (
        <ApprovedRecordActions
          submission={submission}
          detail={detail}
          maxScore={maxScore}
          itemMeta={itemMeta}
          onBusyChange={onBusyChange}
          onDone={onDone}
          onConflict={(message) => {
            setNotice(message);
            reload();
          }}
        />
      ) : notice ? (
        <Button
          variant="secondary"
          size="compact"
          onClick={() => notifyDataChanged("submissions")}
          className="w-full"
        >
          목록 새로고침
        </Button>
      ) : null}
    </div>
  );
}

function ApprovedRecordActions({
  submission,
  detail,
  maxScore,
  itemMeta,
  onBusyChange,
  onDone,
  onConflict,
}: {
  submission: SubmissionItem;
  detail: SubmissionDetailView;
  maxScore: number | null;
  itemMeta: CriteriaItemScoreMeta | null;
  onBusyChange?: (busy: boolean) => void;
  onDone: (message: string) => void;
  onConflict: (message: string) => void;
}) {
  const id = useId();
  const [editing, setEditing] = useState(false);
  const [score, setScore] = useState(() =>
    detail.granted_score != null ? String(detail.granted_score) : "",
  );
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isFixedItem = itemMeta?.scoringType === 1;
  const fixedScore = isFixedItem ? getFixedScoreValue(itemMeta?.ruleConfig, maxScore) : null;
  const fixedScoreStr = fixedScore !== null ? String(fixedScore) : "";
  const lookupOptions =
    itemMeta?.scoringType === 3 ? getLookupTableOptions(itemMeta?.ruleConfig) : [];
  const isLookupDropdown = itemMeta?.scoringType === 3 && lookupOptions.length > 0;
  const effectiveScore = isFixedItem && fixedScoreStr ? fixedScoreStr : score;

  const target = `${submission.student_name} 학생의 ‘${submissionTitle(submission)}’`;
  const scoreProblem = checkScore(effectiveScore, maxScore);

  async function handleSaveScore(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (scoreProblem) {
      setError(scoreProblem);
      return;
    }
    const trimmed = reason.trim();
    if (!trimmed) {
      setError("정정 사유를 입력해 주세요.");
      return;
    }
    setBusy(true);
    onBusyChange?.(true);
    setError(null);
    try {
      const value = parseNormalizedNumber(effectiveScore);
      await submissionsApi.updateScore(detail.submission_id, {
        score: value,
        reason: trimmed,
        version: detail.version,
      });
      notifyDataChanged("submissions");
      setEditing(false);
      setReason("");
      onDone(`${target} 인정 점수를 ${value}점으로 정정했습니다.`);
    } catch (err) {
      if (isOptimisticLockConflict(err)) {
        onConflict(
          `${(err as ApiError).message} 최신 내용을 다시 불러왔으니 확인한 뒤 다시 시도해 주세요.`,
        );
      } else {
        setError(err instanceof ApiError ? err.message : "점수를 정정하지 못했습니다.");
      }
    } finally {
      setBusy(false);
      onBusyChange?.(false);
    }
  }

  async function handleDelete() {
    if (busy) return;
    if (!window.confirm(`${target} 실적을 삭제할까요? 삭제하면 집계 점수에서 제외됩니다.`)) {
      return;
    }
    setBusy(true);
    onBusyChange?.(true);
    setError(null);
    try {
      await submissionsApi.remove(detail.submission_id, detail.version);
      notifyDataChanged("submissions");
      onDone(`${target} 실적을 삭제했습니다.`);
    } catch (err) {
      if (isOptimisticLockConflict(err)) {
        onConflict(
          `${(err as ApiError).message} 최신 내용을 다시 불러왔으니 확인한 뒤 다시 시도해 주세요.`,
        );
      } else {
        setError(err instanceof ApiError ? err.message : "실적을 삭제하지 못했습니다.");
      }
    } finally {
      setBusy(false);
      onBusyChange?.(false);
    }
  }

  return (
    <div className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-outline-variant/40">
      {error ? <FormError message={error} /> : null}
      {editing ? (
        <form
          aria-busy={busy}
          onSubmit={(event) => void handleSaveScore(event)}
          className="flex flex-col gap-gutter-sm"
        >
          <fieldset disabled={busy} className="contents">
            <Field
              label={
                isFixedItem
                  ? "새 인정 점수 (고정 배점)"
                  : isLookupDropdown
                    ? "새 인정 점수 (급간 선택)"
                    : maxScore === null
                      ? "새 인정 점수 (필수)"
                      : `새 인정 점수 (필수, 최대 ${maxScore}점)`
              }
              htmlFor={`${id}-edit-score`}
            >
              {isFixedItem ? (
                <input
                  id={`${id}-edit-score`}
                  type="number"
                  disabled
                  value={effectiveScore}
                  className={`${fieldClass} disabled:opacity-75`}
                />
              ) : isLookupDropdown ? (
                <select
                  id={`${id}-edit-score`}
                  required
                  value={score}
                  onChange={(event) => setScore(event.target.value)}
                  className={fieldClass}
                >
                  <option value="">급간·등급 선택</option>
                  {lookupOptions.map((opt) => (
                    <option key={opt.value} value={String(opt.score)}>
                      {opt.displayText}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={`${id}-edit-score`}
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
              )}
            </Field>
            <Field label="정정 사유 (필수)" htmlFor={`${id}-edit-reason`}>
              <textarea
                id={`${id}-edit-reason`}
                rows={2}
                required
                maxLength={5000}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="점수를 정정하는 이유를 적어 주세요."
                className={fieldClass}
              />
            </Field>
            <div className="flex items-center gap-gutter-xs">
              <Button type="submit" size="compact" className="flex-1">
                {busy ? "저장 중..." : "정정 저장"}
              </Button>
              <Button
                variant="secondary"
                size="compact"
                onClick={() => {
                  setEditing(false);
                  setError(null);
                  setScore(detail.granted_score != null ? String(detail.granted_score) : "");
                  setReason("");
                }}
              >
                취소
              </Button>
            </div>
          </fieldset>
        </form>
      ) : (
        <div className="flex items-center gap-gutter-xs">
          <Button
            variant="secondary"
            size="compact"
            disabled={busy}
            onClick={() => {
              setError(null);
              setScore(detail.granted_score != null ? String(detail.granted_score) : "");
              setEditing(true);
            }}
            className="flex-1 gap-gutter-xs"
          >
            <Icon name="edit" className="text-[18px]" />
            점수 정정
          </Button>
          <Button
            variant="dangerText"
            size="compact"
            disabled={busy}
            onClick={() => void handleDelete()}
            className="flex-1 gap-gutter-xs"
          >
            <Icon name="delete" className="text-[18px]" />
            {busy ? "삭제 중..." : "실적 삭제"}
          </Button>
        </div>
      )}
    </div>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col">
      <dt className="font-label text-label-md text-on-surface-variant">{label}</dt>
      <dd className="font-title text-title-md text-on-surface tabular-nums">{children}</dd>
    </div>
  );
}

function TextBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-gutter-xs">
      <h3 className="font-label text-label-md text-on-surface-variant tabular-nums">{title}</h3>
      <p className="font-body text-body-md text-on-surface whitespace-pre-wrap break-words">
        {children}
      </p>
    </section>
  );
}

function Attachments({ detail }: { detail: SubmissionDetailView }) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isWebLink = detail.link_url ? /^https?:\/\//i.test(detail.link_url) : false;

  async function handleDownload() {
    if (downloading) return;
    setDownloading(true);
    setError(null);
    try {
      await downloadWithTicket(
        () => submissionsApi.issueDownloadTicket(detail.submission_id),
        detail.original_filename ?? undefined,
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "첨부파일을 내려받지 못했습니다.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <section className="flex flex-col gap-gutter-xs">
      <h3 className="font-label text-label-md text-on-surface-variant">첨부파일</h3>
      {detail.file_path ? (
        <div className="rounded-md bg-surface-container-low px-gutter-sm py-gutter-xs flex items-center justify-between gap-gutter-sm">
          <span className="min-w-0 flex items-center gap-gutter-xs font-body text-body-md text-on-surface">
            <Icon name="description" className="text-[18px] text-primary shrink-0" />
            <span className="truncate">{detail.original_filename ?? "첨부파일"}</span>
          </span>
          <Button
            variant="text"
            size="compact"
            label="md"
            disabled={downloading}
            onClick={() => void handleDownload()}
            className="shrink-0"
          >
            {downloading ? "받는 중..." : "다운로드"}
          </Button>
        </div>
      ) : (
        <p className="font-body text-body-md text-on-surface">첨부한 파일이 없습니다.</p>
      )}
      {error ? <FormError message={error} /> : null}
      {detail.link_url ? (
        isWebLink ? (
          <a
            href={detail.link_url}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-10 inline-flex items-center gap-gutter-xs font-label text-label-md text-primary hover:underline"
          >
            <Icon name="open_in_new" className="text-[16px]" />
            학생이 낸 링크 열기
          </a>
        ) : (
          <p className="font-body text-body-sm text-on-surface-variant break-all">
            학생이 낸 링크: {detail.link_url}
          </p>
        )
      ) : null}
    </section>
  );
}

type DecisionFormProps = {
  submission: SubmissionItem;
  detail: SubmissionDetailView | null;
  maxScore: number | null;
  itemMeta: CriteriaItemScoreMeta | null;
  onBusyChange?: (busy: boolean) => void;
  onDone: (message: string) => void;
  onConflict: (message: string) => void;
};

function DecisionForm({
  submission,
  detail,
  maxScore,
  itemMeta,
  onBusyChange,
  onDone,
  onConflict,
}: DecisionFormProps) {
  const id = useId();
  const [decision, setDecision] = useState<Decision>("approve");
  const [score, setScore] = useState("");
  const [comment, setComment] = useState("");
  const [draft, setDraft] = useState<ReviewDraftResult | null>(null);
  const [isDrafting, setIsDrafting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isFixedItem = itemMeta?.scoringType === 1;
  const fixedScore = isFixedItem ? getFixedScoreValue(itemMeta?.ruleConfig, maxScore) : null;
  const fixedScoreStr = fixedScore !== null ? String(fixedScore) : "";
  const lookupOptions =
    itemMeta?.scoringType === 3 ? getLookupTableOptions(itemMeta?.ruleConfig) : [];
  const isLookupDropdown = itemMeta?.scoringType === 3 && lookupOptions.length > 0;
  const achievedValue = (detail as DetailWithScoring | null)?.achieved_value?.trim() || "";
  const achievedMatch =
    isLookupDropdown && achievedValue
      ? lookupOptions.find((opt) => opt.label.toLowerCase() === achievedValue.toLowerCase())
      : undefined;
  const effectiveScore = isFixedItem && fixedScoreStr
    ? fixedScoreStr
    : score || (achievedMatch ? String(achievedMatch.score) : "");

  const needsComment = decision !== "approve";
  const scoreProblem = checkScore(effectiveScore, maxScore);

  async function handleDraft() {
    if (isDrafting) return;
    setIsDrafting(true);
    setError(null);
    try {
      setDraft(await aiApi.teacherReviewDraft({ submission_id: submission.submission_id }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "AI 심사 의견 초안을 만들지 못했습니다.");
    } finally {
      setIsDrafting(false);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!detail || isSubmitting) return;
    if (decision === "approve" && scoreProblem) {
      setError(scoreProblem);
      return;
    }
    const trimmed = comment.trim();
    if (needsComment && !trimmed) {
      setError("학생이 이유를 알 수 있도록 심사 의견을 적어 주세요.");
      return;
    }

    setIsSubmitting(true);
    onBusyChange?.(true);
    setError(null);
    try {
      const target = `${submission.student_name} 학생의 ‘${submissionTitle(submission)}’`;
      let message: string;
      if (decision === "approve") {
        const value = parseNormalizedNumber(effectiveScore);
        await submissionsApi.approve(submission.submission_id, {
          score: value,
          comment: trimmed || null,
          version: detail.version,
        });
        message = `${target} 증빙을 ${value}점으로 승인했습니다.`;
      } else {
        await submissionsApi.reject(submission.submission_id, {
          status_code: decision === "reject" ? 4 : 5,
          comment: trimmed,
          version: detail.version,
        });
        message =
          decision === "reject"
            ? `${target} 증빙을 반려했습니다.`
            : `${target} 증빙에 보완을 요청했습니다.`;
      }
      notifyDataChanged("submissions");
      onDone(message);
    } catch (err) {
      if (isOptimisticLockConflict(err)) {
        onConflict(
          `${(err as ApiError).message} 최신 내용을 다시 불러왔으니 확인한 뒤 심사해 주세요.`,
        );
      } else {
        setError(err instanceof ApiError ? err.message : "심사 결과를 저장하지 못했습니다.");
      }
    } finally {
      setIsSubmitting(false);
      onBusyChange?.(false);
    }
  }

  return (
    <form
      aria-busy={isSubmitting}
      onSubmit={(event) => void handleSubmit(event)}
      className="flex flex-col gap-gutter-md pt-gutter-md border-t border-outline-variant/40"
    >
      {error ? <FormError message={error} /> : null}
      <fieldset disabled={isSubmitting || !detail} className="contents">
        <fieldset className="flex flex-col gap-gutter-xs">
          <legend className="font-label text-label-md text-on-surface mb-1">심사 판정</legend>
          <div className="grid grid-cols-3 gap-gutter-xs">
            {decisions.map((item) => (
              <RadioCard
                key={item.value}
                name="decision"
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
        {decision === "approve" ? (
          <Field
            label={
              isFixedItem
                ? "인정 점수 (고정 배점)"
                : isLookupDropdown
                  ? "인정 점수 (급간 선택)"
                  : maxScore === null
                    ? "인정 점수 (필수)"
                    : `인정 점수 (필수, 최대 ${maxScore}점)`
            }
            htmlFor={`${id}-score`}
          >
            {isFixedItem ? (
              <input
                id={`${id}-score`}
                type="number"
                disabled
                value={effectiveScore}
                className={`${fieldClass} disabled:opacity-75`}
              />
            ) : isLookupDropdown ? (
              <select
                id={`${id}-score`}
                required
                value={effectiveScore}
                onChange={(event) => setScore(event.target.value)}
                className={fieldClass}
              >
                <option value="">급간·등급 선택</option>
                {lookupOptions.map((opt) => (
                  <option key={opt.value} value={String(opt.score)}>
                    {opt.displayText}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={`${id}-score`}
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
            )}
          </Field>
        ) : null}
        <Field
          label={needsComment ? "심사 의견 (필수)" : "심사 의견 (선택)"}
          htmlFor={`${id}-comment`}
        >
          <textarea
            id={`${id}-comment`}
            rows={3}
            required={needsComment}
            maxLength={5000}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder={
              needsComment ? "무엇이 부족한지 학생에게 알려 주세요." : "학생에게 전할 말을 적어 주세요."
            }
            className={fieldClass}
          />
        </Field>
        {draft ? (
          <div
            role="note"
            className="rounded-md bg-info-container/70 text-on-info-container px-gutter-md py-gutter-sm flex flex-col items-start gap-gutter-xs font-body text-body-sm"
          >
            <span className="font-label text-label-md tabular-nums">
              AI 초안 · 제안 점수 {formatScore(draft.recommended_score)}
            </span>
            {draft.guideline_summary ? <p>{draft.guideline_summary}</p> : null}
            {draft.teacher_comment_draft ? (
              <>
                <p className="whitespace-pre-wrap">“{draft.teacher_comment_draft}”</p>
                <Button
                  variant="text"
                  size="sm"
                  label="md"
                  onClick={() => setComment(draft.teacher_comment_draft)}
                  className="-ml-gutter-sm"
                >
                  이 문장을 심사 의견에 넣기
                </Button>
              </>
            ) : null}
          </div>
        ) : (
          <Button
            variant="text"
            size="sm"
            label="md"
            disabled={isDrafting}
            onClick={() => void handleDraft()}
            className="self-start gap-gutter-xs -ml-gutter-sm"
          >
            <Icon name="auto_awesome" className="text-[16px]" />
            {isDrafting ? "AI가 초안을 쓰는 중..." : "AI 심사 의견 초안 보기"}
          </Button>
        )}
        <Button type="submit" size="compact" className="w-full gap-gutter-xs">
          <Icon name="check" className="text-[18px]" />
          {isSubmitting
            ? "저장 중..."
            : decision === "approve"
              ? scoreProblem
                ? "승인"
                : `${parseNormalizedNumber(effectiveScore)}점으로 승인`
              : decision === "reject"
                ? "반려"
                : "보완 요청 보내기"}
        </Button>
      </fieldset>
    </form>
  );
}

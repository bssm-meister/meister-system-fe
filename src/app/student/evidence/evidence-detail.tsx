"use client";

import { useState } from "react";
import { SidePanel } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ApiError, downloadWithTicket, submissionsApi } from "@/lib/api";
import type { StudentSubmissionRow } from "@/lib/api/endpoints/student";
import type { SubmissionDetailView } from "@/lib/api/endpoints/submissions";
import { cn } from "@/lib/cn";
import { formatKstDate, formatKstDateTime, submissionStatusText, submissionStatusTone } from "@/lib/certification";
import { ErrorNotice } from "@/components/ui/error-notice";
import type { KeyedLoad } from "@/lib/hooks/use-keyed-load";
import {
  canAppealEvidence,
  canDeleteEvidence,
  canResubmitEvidence,
  evidenceTitle,
  getEvidenceStepCount,
  getSubmissionRound,
  grantedScoreLabel,
  submissionLogLabel,
} from "./evidences";
import { useEvidenceActions } from "./use-evidence-actions";
import { useSubmissionDetail } from "./use-submissions";

const steps = ["온라인 입력", "확인 평가", "인증위 심의", "학교장 수여"];

/** 데스크톱에서 목록 옆에 붙는 상세. 모바일은 evidence-detail 다이얼로그로 연다. */
export function EvidenceDetailPanel({ evidence }: { evidence: StudentSubmissionRow }) {
  const load = useSubmissionDetail(
    evidence.submission_id,
    `${evidence.version}-${evidence.status_code}`,
  );
  const status = load.data?.status ?? evidence.status;
  const statusCode = load.data?.status_code ?? evidence.status_code;

  return (
    <SidePanel label="선택한 증빙 상세" className="lg:w-[400px] max-lg:hidden">
      <div className="flex flex-col gap-gutter-lg">
        <div className="flex items-start justify-between gap-gutter-sm pb-gutter-md border-b border-outline-variant/40">
          <h2 className="min-w-0 font-headline text-headline-lg text-on-surface text-balance">
            {evidenceTitle(evidence, load.data)}
          </h2>
          <Badge
            tone={submissionStatusTone(statusCode, status)}
            className="shrink-0 whitespace-nowrap mt-1"
          >
            {submissionStatusText(statusCode, status)}
          </Badge>
        </div>
        <EvidenceDetailBody evidence={evidence} load={load} />
      </div>
    </SidePanel>
  );
}

type EvidenceDetailBodyProps = {
  evidence: StudentSubmissionRow;
  load: KeyedLoad<SubmissionDetailView>;
};

/** 제목 아래의 상세 내용과 할 수 있는 일 */
export function EvidenceDetailBody({ evidence, load }: EvidenceDetailBodyProps) {
  const { data: detail, error, isLoading, reload } = load;
  const statusCode = detail?.status_code ?? evidence.status_code;
  const completedSteps = getEvidenceStepCount(statusCode);
  const round = detail ? getSubmissionRound(detail.logs) : 1;

  return (
    <>
      <ol aria-label="인증 진행 단계" className="grid grid-cols-4 gap-gutter-xs">
        {steps.map((step, index) => (
          <Step
            key={step}
            number={index + 1}
            label={step}
            completed={index < completedSteps}
            nextCompleted={index + 1 < completedSteps}
            last={index === steps.length - 1}
          />
        ))}
      </ol>
      {detail?.teacher_comment ? (
        <div className="rounded-md bg-warning-container/60 p-gutter-md flex flex-col gap-gutter-xs text-on-warning-container">
          <span className="font-label text-label-lg">선생님 의견</span>
          <p className="font-body text-body-md text-pretty whitespace-pre-wrap">
            {detail.teacher_comment}
          </p>
        </div>
      ) : null}
      <dl className="grid grid-cols-2 gap-gutter-md bg-surface-container-low rounded-md lg:rounded-lg p-gutter-md">
        <Meta label="영역">{evidence.area_name}</Meta>
        <Meta label="항목">{evidence.item_name ?? "—"}</Meta>
        <Meta label="제출일">
          {formatKstDate(evidence.created_at)}
          {round > 1 ? ` · ${round}번째 제출` : ""}
        </Meta>
        {detail ? <Meta label="활동일">{formatKstDate(detail.activity_date)}</Meta> : null}
        <Meta label="인정 점수">
          {grantedScoreLabel(detail ? detail.granted_score : evidence.score, statusCode)}
        </Meta>
      </dl>
      {error ? <ErrorNotice onRetry={reload}>{error}</ErrorNotice> : null}
      {isLoading ? (
        <p role="status" className="font-body text-body-sm text-on-surface-variant">
          첨부 파일과 처리 이력을 불러오는 중입니다...
        </p>
      ) : null}
      {detail ? (
        <>
          {detail.description ? (
            <Section title="활동 설명">
              <p className="font-body text-body-md text-on-surface text-pretty whitespace-pre-wrap">
                {detail.description}
              </p>
            </Section>
          ) : null}
          <Section title="첨부한 자료">
            <Attachments key={detail.submission_id} detail={detail} />
          </Section>
          {detail.logs.length > 0 ? (
            <Section title="처리 이력">
              <ul className="divide-y divide-outline-variant/40">
                {detail.logs.map((entry) => (
                  <li
                    key={entry.log_id}
                    className="py-gutter-sm first:pt-0 last:pb-0 flex items-start justify-between gap-gutter-sm"
                  >
                    <div className="flex flex-col gap-gutter-xs min-w-0">
                      <span className="font-body text-body-sm text-on-surface">
                        {submissionLogLabel(entry)}
                      </span>
                      {entry.comment ? (
                        <span className="font-body text-body-sm text-on-surface-variant break-words">
                          {entry.comment}
                        </span>
                      ) : null}
                    </div>
                    <span className="font-label text-label-md text-on-surface-variant tabular-nums shrink-0">
                      {formatKstDateTime(entry.created_at)}
                    </span>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}
        </>
      ) : null}
      <EvidenceActions evidence={evidence} statusCode={statusCode} />
    </>
  );
}

function EvidenceActions({
  evidence,
  statusCode,
}: {
  evidence: StudentSubmissionRow;
  statusCode: number;
}) {
  const { resubmit, appeal, remove } = useEvidenceActions();
  const canResubmit = canResubmitEvidence(statusCode);
  const canAppeal = canAppealEvidence(statusCode);
  const canDelete = canDeleteEvidence(statusCode);
  if (!canResubmit && !canAppeal && !canDelete) return null;

  return (
    <div className="flex gap-gutter-sm pt-gutter-md border-t border-outline-variant/40 *:flex-1">
      {canAppeal ? (
        <Button variant="secondary" size="compact" onClick={() => appeal(evidence)}>
          이의신청
        </Button>
      ) : null}
      {canResubmit ? (
        <Button size="compact" onClick={() => resubmit(evidence)}>
          보완해서 다시 제출
        </Button>
      ) : null}
      {canDelete ? (
        <Button variant="dangerText" size="compact" onClick={() => remove(evidence)}>
          제출 삭제
        </Button>
      ) : null}
    </div>
  );
}

function Attachments({ detail }: { detail: SubmissionDetailView }) {
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDownload() {
    setIsDownloading(true);
    setError(null);
    try {
      await downloadWithTicket(
        () => submissionsApi.issueDownloadTicket(detail.submission_id),
        detail.original_filename ?? undefined,
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "파일을 내려받지 못했습니다.");
    } finally {
      setIsDownloading(false);
    }
  }

  if (!detail.file_path && !detail.link_url) {
    return (
      <p className="font-body text-body-sm text-on-surface-variant">
        첨부한 파일이나 링크가 없습니다.
      </p>
    );
  }

  return (
    <>
      {detail.file_path ? (
        <div className="flex items-center justify-between gap-gutter-sm pl-gutter-md pr-gutter-xs py-gutter-xs rounded-md bg-surface-container-low">
          <span className="flex items-center gap-gutter-sm min-w-0">
            <Icon name="description" className="text-[18px] text-primary shrink-0" />
            <span className="font-body text-body-md text-on-surface truncate">
              {detail.original_filename ?? "첨부 파일"}
            </span>
          </span>
          <Button
            variant="text"
            label="md"
            size="compact"
            disabled={isDownloading}
            onClick={() => void handleDownload()}
            className="shrink-0"
          >
            {isDownloading ? "받는 중..." : "내려받기"}
          </Button>
        </div>
      ) : null}
      {detail.link_url ? (
        <a
          href={detail.link_url}
          target="_blank"
          rel="noopener noreferrer"
          className="self-start inline-flex items-center gap-gutter-xs min-h-10 font-label text-label-lg text-primary hover:underline rounded-xs focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Icon name="open_in_new" className="text-[16px]" />
          제출한 링크 열기
        </a>
      ) : null}
      {error ? (
        <p role="alert" className="font-body text-body-sm text-error">
          {error}
        </p>
      ) : null}
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-gutter-xs">
      <h3 className="font-label text-label-md text-on-surface-variant">{title}</h3>
      {children}
    </section>
  );
}

function Step({
  number,
  label,
  completed,
  nextCompleted,
  last,
}: {
  number: number;
  label: string;
  completed: boolean;
  nextCompleted: boolean;
  last: boolean;
}) {
  return (
    <li className="flex flex-col gap-gutter-xs">
      <div className="flex items-center gap-gutter-xs">
        <span
          className={cn(
            "w-5 h-5 lg:w-6 lg:h-6 rounded-full inline-flex items-center justify-center font-label text-label-sm lg:text-label-md tabular-nums shrink-0",
            completed
              ? "bg-success text-on-success"
              : "bg-surface-container-high text-on-surface-variant",
          )}
        >
          {completed ? <Icon name="check" className="text-[13px] lg:text-[14px]" /> : number}
        </span>
        {last ? null : (
          <span
            className={cn("flex-1 h-0.5", nextCompleted ? "bg-success" : "bg-outline-variant/40")}
          />
        )}
      </div>
      <span
        className={cn(
          "font-label text-label-sm lg:text-label-md lg:leading-tight",
          completed ? "text-on-surface" : "text-on-surface-variant",
        )}
      >
        {label}
        {completed ? <span className="sr-only"> 완료</span> : null}
      </span>
    </li>
  );
}

function Meta({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="font-label text-label-sm lg:text-label-md text-on-surface-variant">{label}</dt>
      <dd className="mt-0.5 font-label text-label-lg text-on-surface tabular-nums break-keep">
        {children}
      </dd>
    </div>
  );
}

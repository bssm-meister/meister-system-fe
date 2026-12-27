"use client";

import { useState } from "react";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { SidePanel } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { downloadWithTicket, submissionsApi } from "@/lib/api";
import type { SubmissionDetailView } from "@/lib/api/endpoints/submissions";
import { cn } from "@/lib/cn";
import { formatKstDate, formatKstDateTime, formatScore } from "../certification";
import {
  canAppealEvidence,
  canDeleteEvidence,
  canResubmitEvidence,
  getEvidenceStepCount,
  getEvidenceTone,
  type EvidenceListItem,
} from "./evidences";

const steps = ["온라인 입력", "확인 평가", "인증위 심의", "학교장 수여"];

export function EvidenceDetail({
  evidence,
  detail,
  onRefresh,
  onDelete,
  ref,
}: {
  evidence: EvidenceListItem;
  detail: SubmissionDetailView | null;
  onRefresh: () => void | Promise<void>;
  onDelete: () => void;
  ref?: React.Ref<HTMLElement>;
}) {
  const { open } = useDialog();
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const completedSteps = getEvidenceStepCount(evidence.status_code);
  const tone = getEvidenceTone(evidence);
  const currentVersion = detail?.version ?? evidence.version;

  async function handleDownload() {
    setDownloadError(null);
    try {
      await downloadWithTicket(
        () => submissionsApi.issueDownloadTicket(evidence.submission_id),
        detail?.original_filename ?? undefined,
      );
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : "첨부파일을 다운로드하지 못했습니다.");
    }
  }

  return (
    <SidePanel ref={ref} label="선택된 증빙 상세 패널" className="lg:w-[400px]">
      <div className="flex flex-col gap-gutter-md lg:gap-gutter-lg">
        <div className="flex items-start justify-between gap-gutter-sm pb-gutter-sm lg:pb-gutter-md border-b border-outline-variant/40">
          <div className="flex flex-col gap-0.5 lg:gap-gutter-xs min-w-0">
            <span className="font-label text-label-md text-on-surface-variant">증빙 상세 정보</span>
            <h2 className="font-title text-title-lg lg:font-headline lg:text-headline-lg text-on-surface text-balance">
              {detail?.detail ?? evidence.item_name ?? `증빙 #${evidence.submission_id}`}
            </h2>
          </div>
          <Badge tone={tone} className="shrink-0 whitespace-nowrap lg:mt-1">
            {evidence.status}
          </Badge>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface-variant max-lg:hidden">
            인증 진행 단계
          </span>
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
        </div>
        <dl className="grid grid-cols-2 gap-gutter-sm lg:gap-gutter-md bg-surface-container-low rounded-md lg:rounded-lg p-gutter-md">
          <Meta label="영역/항목" strong>
            {evidence.area_name} / {detail?.item_name ?? evidence.item_name ?? "—"}
          </Meta>
          <Meta label="제출일">{formatKstDate(evidence.created_at)}</Meta>
          <Meta label="인정 점수" strong>
            {evidence.score == null ? "심사 전" : formatScore(evidence.score)}
          </Meta>
          <Meta label="버전">v{currentVersion}</Meta>
        </dl>
        {detail?.teacher_comment ? (
          <div className="rounded-md bg-warning-container/60 p-gutter-sm font-body text-body-sm text-on-warning-container">
            심사 의견: {detail.teacher_comment}
          </div>
        ) : null}
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface-variant max-lg:hidden">
            첨부파일
          </span>
          {detail?.file_path ? (
            <div className="flex items-center justify-between gap-gutter-sm p-gutter-sm lg:p-gutter-md rounded-md bg-surface-container-low">
              <div className="flex items-center gap-gutter-sm min-w-0">
                <div className="w-8 h-8 rounded-sm bg-primary-soft text-primary flex items-center justify-center shrink-0">
                  <Icon name="description" className="text-[18px]" />
                </div>
                <div className="min-w-0 font-body text-body-md text-on-surface truncate">
                  {detail.original_filename ?? "첨부파일"}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleDownload()}
                className="font-label text-label-md text-primary hover:underline shrink-0 whitespace-nowrap"
              >
                열기
              </button>
            </div>
          ) : (
            <p className="font-body text-body-sm text-on-surface-variant">첨부 파일이 없습니다.</p>
          )}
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
          {downloadError ? (
            <p role="alert" className="font-body text-body-sm text-error">
              {downloadError}
            </p>
          ) : null}
          <p className="font-body text-body-sm text-on-surface-variant max-lg:hidden">
            첨부파일은 60초 동안 유효한 일회용 티켓 링크로 열립니다.
          </p>
        </div>
        <div className="flex flex-col gap-gutter-sm max-lg:hidden">
          <span className="font-label text-label-md text-on-surface-variant">처리 이력</span>
          {detail && detail.logs.length > 0 ? (
            <ul className="divide-y divide-outline-variant/40 max-h-48 overflow-y-auto">
              {detail.logs.map((entry) => (
                <li
                  key={entry.log_id}
                  className="py-gutter-sm first:pt-0 last:pb-0 flex items-start justify-between gap-gutter-sm"
                >
                  <div className="flex flex-col gap-gutter-xs min-w-0">
                    <span className="font-body text-body-sm text-on-surface">
                      {entry.action_type}
                    </span>
                    {entry.comment ? (
                      <span className="font-label text-label-md text-on-surface-variant break-words">
                        {entry.comment}
                      </span>
                    ) : null}
                  </div>
                  <span className="font-label text-label-sm text-on-surface-variant tabular-nums shrink-0">
                    {formatKstDateTime(entry.created_at)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="font-body text-body-sm text-on-surface-variant">이력이 없습니다.</p>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-gutter-xs lg:pt-gutter-md lg:border-t lg:border-outline-variant/40">
        {canResubmitEvidence(evidence.status_code) ? (
          <Button
            variant="secondary"
            size="compact"
            onClick={() =>
              open("evidence-resubmit", {
                data: {
                  submissionId: evidence.submission_id,
                  version: currentVersion,
                  title: detail?.detail ?? evidence.item_name ?? undefined,
                  area: evidence.area_name,
                  teacherComment: detail?.teacher_comment,
                  activityDate: detail?.activity_date,
                  onSaved: onRefresh,
                  onConflict: onRefresh,
                },
              })
            }
            className="w-full"
          >
            보완 재제출
          </Button>
        ) : null}
        {canAppealEvidence(evidence.status_code) ? (
          <Button
            variant="secondary"
            size="compact"
            onClick={() =>
              open("appeal-create", {
                data: {
                  submissionId: evidence.submission_id,
                  version: currentVersion,
                  title: detail?.detail ?? evidence.item_name ?? undefined,
                  currentScore: evidence.score,
                  onSaved: onRefresh,
                  onConflict: onRefresh,
                },
              })
            }
            className="w-full"
          >
            이의신청
          </Button>
        ) : null}
        {canDeleteEvidence(evidence.status_code) ? (
          <Button
            variant="secondary"
            size="compact"
            onClick={onDelete}
            className="w-full text-error!"
          >
            제출 삭제
          </Button>
        ) : null}
      </div>
    </SidePanel>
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
      </span>
    </li>
  );
}

function Meta({
  label,
  strong = false,
  children,
}: {
  label: string;
  strong?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt className="font-label text-label-sm lg:text-label-md text-on-surface-variant">{label}</dt>
      <dd
        className={cn(
          "text-on-surface mt-0.5 tabular-nums",
          strong
            ? "font-label text-label-lg lg:font-title lg:text-title-md"
            : "font-body text-body-md",
        )}
      >
        {children}
      </dd>
    </div>
  );
}

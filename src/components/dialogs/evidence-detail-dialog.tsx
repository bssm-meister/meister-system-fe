"use client";

import { useEffect, useState } from "react";
import { formatKstDate, formatKstDateTime, formatScore, submissionStatusTone } from "@/app/student/certification";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { downloadWithTicket, submissionsApi } from "@/lib/api";
import type { SubmissionDetailView } from "@/lib/api/endpoints/submissions";
import { cn } from "@/lib/cn";

export type EvidenceDetailData = {
  submissionId?: number;
  title: string;
  area: string;
  category?: string;
  submittedAt: string;
  status: string;
  statusTone: BadgeTone;
  score: string;
  reviewer: string;
  fileName: string;
  history: Array<{ label: string; at?: string }>;
};

const fallback: EvidenceDetailData = {
  title: "증빙 상세",
  area: "인증 영역",
  submittedAt: "—",
  status: "확인 중",
  statusTone: "pending",
  score: "—",
  reviewer: "담당 교사",
  fileName: "첨부파일",
  history: [],
};

export default function EvidenceDetailDialog() {
  const input = useDialogData<EvidenceDetailData>(fallback);
  const [detail, setDetail] = useState<SubmissionDetailView | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!input.submissionId) return;
    void submissionsApi
      .detail(input.submissionId)
      .then((res) => {
        if (active) setDetail(res);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [input.submissionId]);

  const title = detail?.detail ?? input.title;
  const status = detail?.status ?? input.status;
  const statusTone = detail ? submissionStatusTone(detail.status_code, detail.status) : input.statusTone;
  const score = detail ? formatScore(detail.granted_score) : input.score;
  const fileName = detail?.original_filename ?? input.fileName;
  const history =
    detail && detail.logs.length > 0
      ? detail.logs.map((log) => ({
          label: log.comment ? `${log.action_type} · ${log.comment}` : log.action_type,
          at: formatKstDateTime(log.created_at),
        }))
      : input.history;

  async function handleDownload() {
    if (!input.submissionId) return;
    setDownloadError(null);
    try {
      await downloadWithTicket(
        () => submissionsApi.issueDownloadTicket(input.submissionId!),
        fileName,
      );
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : "첨부파일을 다운로드하지 못했습니다.");
    }
  }

  const isImage = /\.(jpe?g|png|webp)$/i.test(fileName);

  return (
    <DialogFrame
      labelledBy="sub-detail-title"
      describedBy="sub-detail-desc"
      className="max-w-[760px]"
    >
      <DialogHeader
        titleId="sub-detail-title"
        title="증빙 상세"
        descriptionId="sub-detail-desc"
        description={title}
      />
      <div className="grid md:grid-cols-12 gap-gutter-md md:gap-gutter-lg items-stretch">
        <div className="md:col-span-5 rounded-md bg-surface-container-low max-md:border border-outline-variant/40 p-gutter-md flex flex-col justify-between gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-outline-variant/30">
            <div className="flex items-center gap-gutter-xs min-w-0">
              <Icon
                name={isImage ? "image" : "picture_as_pdf"}
                className={cn("text-[18px] shrink-0", isImage ? "text-primary" : "text-error")}
              />
              <span className="font-label text-label-md text-on-surface truncate">
                {fileName || "첨부파일 없음"}
              </span>
            </div>
          </div>
          <div className="flex-1 min-h-32 flex flex-col items-center justify-center gap-gutter-sm text-center">
            <Icon name={isImage ? "image" : "description"} className="text-[40px] text-primary" />
            <span className="font-label text-label-lg text-on-surface">{title}</span>
            {detail?.file_path && input.submissionId ? (
              <Button variant="secondary" size="sm" onClick={() => void handleDownload()}>
                일회용 티켓으로 열기
              </Button>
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
            {downloadError ? (
              <p role="alert" className="font-body text-body-sm text-error">
                {downloadError}
              </p>
            ) : null}
          </div>
        </div>
        <div className="md:col-span-7 flex flex-col gap-gutter-md">
          <dl className="grid grid-cols-2 gap-x-gutter-md gap-y-gutter-sm">
            <Meta label="영역">{input.area}</Meta>
            <Meta label="항목">{detail?.item_name ?? input.category ?? title}</Meta>
            <Meta label="활동일/제출일">
              {detail?.activity_date ? formatKstDate(detail.activity_date) : input.submittedAt}
            </Meta>
            <div className="flex flex-col items-start gap-gutter-xs">
              <dt className="font-label text-label-md text-on-surface-variant">상태</dt>
              <dd>
                <Badge tone={statusTone} className="tabular-nums">
                  {status}
                </Badge>
              </dd>
            </div>
            <Meta label="점수" className="font-title text-title-md text-primary">
              {score}
            </Meta>
            <Meta label="버전">{detail ? `v${detail.version}` : "—"}</Meta>
          </dl>
          {detail?.teacher_comment ? (
            <div className="rounded-md bg-warning-container/60 p-gutter-sm text-on-warning-container font-body text-body-sm">
              심사 의견: {detail.teacher_comment}
            </div>
          ) : null}
          <div className="pt-gutter-md border-t border-outline-variant/40 flex flex-col gap-gutter-sm">
            <span className="font-label text-label-md text-on-surface">진행 이력</span>
            {history.length === 0 ? (
              <p className="font-body text-body-sm text-on-surface-variant">
                기록된 처리 이력이 없습니다.
              </p>
            ) : (
              <ol className="flex flex-col gap-gutter-sm max-h-48 overflow-y-auto">
                {history.map(({ label, at }, index) => (
                  <li key={`${label}-${index}`} className="flex items-start gap-gutter-sm">
                    <span className="w-6 h-6 rounded-full bg-surface-container text-on-surface flex items-center justify-center font-label text-label-md tabular-nums shrink-0">
                      {index + 1}
                    </span>
                    <div className="flex-1 flex items-center justify-between gap-gutter-sm min-h-6">
                      <span className="font-label text-label-md text-on-surface">{label}</span>
                      <span className="font-label text-label-sm text-on-surface-variant tabular-nums shrink-0">
                        {at}
                      </span>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>
      <DialogFooter>
        <Button variant="text" size="compact" pill closesDialog>
          닫기
        </Button>
      </DialogFooter>
    </DialogFrame>
  );
}

function Meta({
  label,
  className = "font-label text-label-lg text-on-surface",
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col min-w-0">
      <dt className="font-label text-label-md text-on-surface-variant">{label}</dt>
      <dd className={cn("tabular-nums", className)}>{children}</dd>
    </div>
  );
}

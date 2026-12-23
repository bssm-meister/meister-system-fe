"use client";

import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

export type EvidenceDetailData = {
  title: string;
  area: string;
  /** 세부 항목 */
  category?: string;
  submittedAt: string;
  status: string;
  statusTone: BadgeTone;
  score: string;
  reviewer: string;
  fileName: string;
  history: Array<{ label: string; at?: string }>;
  /** 성적표처럼 내용을 읽어 낸 파일만 미리보기에 요약을 보인다 */
  report?: { issuer: string; name: string; date: string; detail: string; total: string };
};

const example: EvidenceDetailData = {
  title: "TOEIC 성적표 (2회차)",
  area: "외국어 능력",
  category: "공인 어학",
  submittedAt: "2026.11.21",
  status: "3 · 인정완료",
  statusTone: "success",
  score: "35점",
  reviewer: "이서연",
  fileName: "TOEIC_2회차.pdf",
  history: [
    { label: "제출", at: "2026.11.21 14:12" },
    { label: "심사 중", at: "2026.11.22 09:30" },
    { label: "인정완료", at: "2026.11.22 15:40 · 이서연" },
  ],
  report: {
    issuer: "ETS OFFICIAL SCORE REPORT",
    name: "TOEIC Listening & Reading",
    date: "응시일 2026.11.15",
    detail: "465 / 425",
    total: "890",
  },
};

const stepTones = [
  { mark: "bg-surface-container text-on-surface", label: "text-on-surface" },
  { mark: "bg-info-container text-on-info-container", label: "text-on-surface" },
];

/** 심사가 끝난 단계의 색 */
const resultTones: Partial<Record<BadgeTone, { mark: string; label: string }>> = {
  success: { mark: "bg-success text-on-success", label: "text-success" },
  warning: { mark: "bg-warning-container text-on-warning-container", label: "text-warning" },
  error: { mark: "bg-error-container text-on-error-container", label: "text-error" },
  appeal: { mark: "bg-appeal-container text-on-appeal-container", label: "text-appeal" },
};

export default function EvidenceDetailDialog() {
  const evidence = useDialogData(example);
  const { title, area, category, submittedAt, status, statusTone, score, reviewer } = evidence;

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
        <FilePreview evidence={evidence} />
        <div className="md:col-span-7 flex flex-col gap-gutter-md">
          <dl className="grid grid-cols-2 gap-x-gutter-md gap-y-gutter-sm">
            <Meta label="영역">{area}</Meta>
            <Meta label="항목">{category ?? title}</Meta>
            <Meta label="제출일">{submittedAt}</Meta>
            <div className="flex flex-col items-start gap-gutter-xs">
              <dt className="font-label text-label-md text-on-surface-variant">상태</dt>
              <dd>
                <Badge tone={statusTone} className="tabular-nums">
                  {status}
                </Badge>
              </dd>
            </div>
            <Meta
              label={statusTone === "success" ? "인정 점수" : "예상 점수"}
              className="font-title text-title-md text-primary"
            >
              {score}
            </Meta>
            <Meta label="심사 교사">{reviewer}</Meta>
          </dl>
          <div className="pt-gutter-md border-t border-outline-variant/40 flex flex-col gap-gutter-sm">
            <span className="font-label text-label-md text-on-surface">진행 이력</span>
            <ol className="flex flex-col gap-gutter-sm">
              {evidence.history.map(({ label, at }, index) => {
                const tone = stepTones[index] ?? resultTones[statusTone] ?? stepTones[0];
                return (
                  <li key={label} className="flex items-start gap-gutter-sm">
                    <span
                      className={cn(
                        "w-6 h-6 rounded-full flex items-center justify-center font-label text-label-md tabular-nums shrink-0",
                        tone.mark,
                      )}
                    >
                      {index + 1}
                    </span>
                    <div className="flex-1 flex items-center justify-between gap-gutter-sm min-h-6">
                      <span className={cn("font-label text-label-lg", tone.label)}>{label}</span>
                      <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                        {at}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ol>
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

function FilePreview({ evidence: { fileName, title, report } }: { evidence: EvidenceDetailData }) {
  const isImage = /\.(jpe?g|png)$/.test(fileName);

  return (
    <div className="md:col-span-5 rounded-md bg-surface-container-low max-md:border border-outline-variant/40 p-gutter-md flex flex-col justify-between gap-gutter-md">
      <div className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-outline-variant/30">
        <div className="flex items-center gap-gutter-xs min-w-0">
          <Icon
            name={isImage ? "image" : "picture_as_pdf"}
            className={cn("text-[18px] shrink-0", isImage ? "text-primary" : "text-error")}
          />
          <span className="font-label text-label-md text-on-surface truncate">{fileName}</span>
        </div>
        <span className="font-label text-label-sm text-on-surface-variant tabular-nums shrink-0">
          1 / 1
        </span>
      </div>
      {report ? (
        <div className="flex-1 flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs border-b border-outline-variant/40 pb-gutter-sm">
            <span className="font-label text-label-sm text-primary">{report.issuer}</span>
            <span className="font-title text-title-md text-on-surface">{report.name}</span>
            <span className="font-label text-label-md text-on-surface-variant tabular-nums">
              {report.date}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-gutter-sm">
            <div className="flex flex-col">
              <span className="font-label text-label-sm text-on-surface-variant">LC / RC</span>
              <span className="font-label text-label-lg text-on-surface tabular-nums">
                {report.detail}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-label text-label-sm text-on-primary-soft">TOTAL</span>
              <span className="font-title text-title-lg text-on-primary-soft tabular-nums">
                {report.total}
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between pt-gutter-xs border-t border-outline-variant/30">
            <span className="font-label text-label-sm text-on-surface-variant">
              김서연 · 2학년 1반
            </span>
            <Icon name="verified" className="text-[18px] text-success" />
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-32 flex flex-col items-center justify-center gap-gutter-sm text-center">
          <Icon name={isImage ? "image" : "description"} className="text-[40px] text-primary" />
          <span className="font-label text-label-lg text-on-surface">{title}</span>
        </div>
      )}
    </div>
  );
}

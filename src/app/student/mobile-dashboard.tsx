"use client";

import Link from "next/link";
import { DialogButton } from "@/components/dialogs/dialog-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Fab } from "@/components/ui/fab";
import { Icon } from "@/components/ui/icon";
import { ProgressBar } from "@/components/ui/progress-bar";
import { useDialog } from "@/components/dialogs/dialog-provider";
import type { AnnualCertificationStatus, StudentSubmissionRow } from "@/lib/api/endpoints/student";
import { areaBarClass, formatKstDate, formatScore, submissionStatusTone } from "./certification";

type MobileDashboardProps = {
  studentLabel: string;
  studentId: number | null;
  studentName: string;
  status: AnnualCertificationStatus | null;
  submissions: StudentSubmissionRow[];
  onRefresh: () => void | Promise<void>;
};

/** 모바일의 내 인증 현황 (실제 API 연동) */
export function MobileDashboard({
  studentLabel,
  studentId,
  studentName,
  status,
  submissions,
  onRefresh,
}: MobileDashboardProps) {
  const { open } = useDialog();
  const recentEvidences = submissions.slice(0, 3);
  const resubmitCount = submissions.filter((row) => row.status_code === 5).length;
  const totalScore = status?.total_score ?? 0;
  const maxScore = status?.max_possible_score ?? 900;
  const pct = maxScore > 0 ? ((totalScore / maxScore) * 100).toFixed(1) : "0.0";
  const certBadgeTone =
    status?.cert_status === "달성"
      ? "success"
      : status?.cert_status === "검토중"
        ? "info"
        : "warning";

  return (
    <div className="flex flex-col gap-gutter-md lg:hidden">
      <div className="flex items-center justify-between gap-gutter-sm">
        <div>
          <span className="font-body text-body-sm text-on-surface-variant">{studentLabel}</span>
          <h1 className="font-headline text-headline-lg text-on-surface">내 인증 현황</h1>
        </div>
        <Button
          size="compact"
          onClick={() => open("evidence-submit", { data: { onSaved: onRefresh } })}
          className="gap-gutter-xs shrink-0"
        >
          <Icon name="upload_file" className="text-[18px]" />
          증빙 제출
        </Button>
      </div>
      <article className="bg-surface-container-lowest rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
        <header className="flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <div className="w-9 h-9 rounded-md bg-success-container text-success flex items-center justify-center shrink-0">
              <Icon name="workspace_premium" className="text-[20px]" />
            </div>
            <div>
              <h2 className="font-title text-title-lg text-on-surface">총 인증 점수</h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                {status ? `${status.year} 학년도` : "집계 중"}
              </p>
            </div>
          </div>
          <Badge tone={certBadgeTone} role="status" className="shrink-0">
            {status?.cert_status ?? "조회 중"}
          </Badge>
        </header>
        <div className="flex items-center justify-between tabular-nums">
          <div className="flex items-baseline gap-gutter-xs">
            <span className="font-display text-display-md-mobile text-on-surface">
              {totalScore}
            </span>
            <span className="font-body text-body-lg text-on-surface-variant">/ {maxScore}점</span>
          </div>
          <span className="font-label text-label-lg text-success">{pct}% 달성</span>
        </div>
        <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-sm border-t border-outline-variant/30">
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between font-label text-label-md">
              <span className="text-on-surface-variant">봉사시간</span>
              <span className="text-on-surface tabular-nums">
                {status?.volunteer_hours ?? 0} / 85h
              </span>
            </div>
            <ProgressBar value={status?.volunteer_hours ?? 0} max={85} />
          </div>
          <div className="flex items-center justify-end gap-gutter-xs tabular-nums">
            <Badge tone="success">상점 +{Math.abs(status?.merit_total ?? 0)}</Badge>
            <Badge tone="error">벌점 −{Math.abs(status?.demerit_total ?? 0)}</Badge>
          </div>
        </div>
      </article>
      {resubmitCount > 0 ? (
        <Link
          href="/student/evidence"
          className="w-full text-left rounded-lg bg-warning-container/70 p-gutter-md flex items-center justify-between gap-gutter-sm"
        >
          <span className="flex items-center gap-gutter-sm min-w-0">
            <span className="w-8 h-8 rounded-md bg-warning-container text-warning flex items-center justify-center shrink-0">
              <Icon name="error" className="text-[18px]" />
            </span>
            <span className="min-w-0 flex flex-col text-on-warning-container">
              <span className="font-title text-title-md">재제출 요청 {resubmitCount}건</span>
              <span className="font-body text-body-sm truncate">
                증빙 내역에서 보완 사유를 확인해 주세요
              </span>
            </span>
          </span>
          <Icon name="chevron_right" className="text-[20px] text-on-warning-container shrink-0" />
        </Link>
      ) : null}
      <section aria-label="영역별 점수" className="flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between px-gutter-xs">
          <h2 className="font-title text-title-lg text-on-surface">5개 영역별 현황</h2>
          <span className="font-label text-label-md text-on-surface-variant tabular-nums">
            총 {maxScore}점 만점
          </span>
        </div>
        <ul className="bg-surface-container-lowest rounded-lg divide-y divide-outline-variant/30">
          {(status?.areas ?? []).map((area, index) => (
            <li key={area.area_id} className="p-gutter-md flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <span className="font-title text-title-md text-on-surface">{area.name}</span>
                <span className="font-label text-label-lg text-primary tabular-nums">
                  {area.score} / {area.max_score}점
                </span>
              </div>
              <ProgressBar
                value={area.score}
                max={area.max_score || 1}
                barClassName={areaBarClass(index)}
              />
            </li>
          ))}
        </ul>
      </section>
      <section aria-label="최근 증빙 내역" className="flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between px-gutter-xs">
          <h2 className="font-title text-title-lg text-on-surface">최근 증빙 내역</h2>
          <Link href="/student/evidence" className="font-label text-label-lg text-primary">
            전체 {submissions.length}건
          </Link>
        </div>
        <ul className="flex flex-col gap-gutter-sm">
          {recentEvidences.length === 0 ? (
            <li className="bg-surface-container-lowest rounded-lg p-gutter-md text-center font-body text-body-sm text-on-surface-variant">
              제출된 증빙 내역이 없습니다.
            </li>
          ) : (
            recentEvidences.map((evidence) => (
              <li key={evidence.submission_id}>
                <DialogButton
                  dialog="evidence-detail"
                  dialogData={{
                    submissionId: evidence.submission_id,
                    title: evidence.item_name ?? `#${evidence.submission_id}`,
                    area: evidence.area_name,
                    submittedAt: formatKstDate(evidence.created_at),
                    status: evidence.status,
                    statusTone: submissionStatusTone(evidence.status_code, evidence.status),
                    score: formatScore(evidence.score),
                    reviewer: "담당 교사",
                    fileName: "",
                    history: [],
                  }}
                  className="w-full text-left bg-surface-container-lowest rounded-lg p-gutter-md flex items-center justify-between gap-gutter-sm"
                >
                  <span className="min-w-0 flex flex-col gap-gutter-xs">
                    <span className="flex items-center gap-gutter-xs">
                      <Badge
                        tone={submissionStatusTone(evidence.status_code, evidence.status)}
                        className="py-0.5!"
                      >
                        {evidence.status}
                      </Badge>
                      <span className="font-label text-label-md text-on-surface-variant">
                        {evidence.area_name}
                      </span>
                    </span>
                    <span className="font-title text-title-md text-on-surface truncate">
                      {evidence.item_name ?? `증빙 #${evidence.submission_id}`}
                    </span>
                  </span>
                  <span className="flex flex-col text-right shrink-0 tabular-nums">
                    <span className="font-title text-title-md text-on-surface">
                      {formatScore(evidence.score)}
                    </span>
                    <span className="font-label text-label-md text-on-surface-variant">
                      {formatKstDate(evidence.created_at).slice(5)}
                    </span>
                  </span>
                </DialogButton>
              </li>
            ))
          )}
        </ul>
      </section>
      <Fab
        icon="print"
        label="인증서"
        dialog="certificate-print"
        dialogData={{
          studentId: studentId ?? undefined,
          student: studentName,
          score: `${totalScore} / ${maxScore}`,
          grade: status?.cert_status ?? "검토중",
        }}
      />
    </div>
  );
}

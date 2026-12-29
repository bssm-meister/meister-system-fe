"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { DialogButton } from "@/components/dialogs/dialog-button";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageMain, PageTitle, SidePanel } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ProgressBar } from "@/components/ui/progress-bar";
import { EmptyRow, SelectableRow } from "@/components/ui/table-rows";
import {
  downloadWithTicket,
  studentApi,
  submissionsApi,
  useAcademicYear,
  useAuth,
} from "@/lib/api";
import type {
  AnnualCertificationStatus,
  CumulativeCertificationStatus,
  StudentSubmissionRow,
} from "@/lib/api/endpoints/student";
import type { SubmissionDetailView } from "@/lib/api/endpoints/submissions";
import { cn } from "@/lib/cn";
import { areaBarClass, formatKstDate, formatScore, submissionStatusTone } from "./certification";
import { MobileDashboard } from "./mobile-dashboard";

const columns: Array<{ caption: string; className?: string }> = [
  { caption: "영역" },
  { caption: "증빙 항목" },
  { caption: "상태" },
  { caption: "예상/인정 점수", className: "text-right" },
  { caption: "제출일", className: "text-right" },
  { caption: "상세", className: "text-right" },
];

export function EvidenceWorkspace() {
  const { user } = useAuth();
  const { year } = useAcademicYear();
  const { open } = useDialog();
  const studentId = user?.student_id ?? null;

  const [status, setStatus] = useState<AnnualCertificationStatus | null>(null);
  const [cumulative, setCumulative] = useState<CumulativeCertificationStatus | null>(null);
  const [submissions, setSubmissions] = useState<StudentSubmissionRow[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<SubmissionDetailView | null>(null);
  const [areaFilter, setAreaFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!studentId) return;
    setLoading(true);
    setError(null);
    try {
      const [annualRes, cumulativeRes, subRes] = await Promise.all([
        studentApi.certificationStatus(studentId, { year }),
        studentApi.cumulativeCertification(studentId).catch(() => null),
        studentApi.submissions(studentId, { year, page: 1, size: 50 }),
      ]);
      setStatus(annualRes);
      setCumulative(cumulativeRes);
      const items = subRes.data?.items ?? [];
      setSubmissions(items);
      setSelectedId((prev) =>
        prev && items.some((item) => item.submission_id === prev)
          ? prev
          : items[0]?.submission_id ?? null,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "인증 현황을 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }, [studentId, year]);

  useEffect(() => {
    const id = queueMicrotask(() => {
      void loadData();
    });
    return () => {
      void id;
    };
  }, [loadData]);

  useEffect(() => {
    let active = true;
    if (!selectedId) {
      queueMicrotask(() => {
        if (active) setDetail(null);
      });
      return () => {
        active = false;
      };
    }
    void submissionsApi
      .detail(selectedId)
      .then((res) => {
        if (active) setDetail(res);
      })
      .catch(() => {
        if (active) setDetail(null);
      });
    return () => {
      active = false;
    };
  }, [selectedId]);

  const areaOptions = useMemo(
    () => Array.from(new Set(submissions.map((row) => row.area_name))),
    [submissions],
  );

  const visibleRows = submissions.filter(
    (row) =>
      (!areaFilter || row.area_name === areaFilter) &&
      (!statusFilter || row.status === statusFilter),
  );

  const selected =
    visibleRows.find((row) => row.submission_id === selectedId) ?? visibleRows[0] ?? null;

  const studentLabel = user
    ? [
        user.grade && user.class_no ? `${user.grade}학년 ${user.class_no}반` : null,
        user.name,
      ]
        .filter(Boolean)
        .join(" · ")
    : "학생";

  const totalScore = status?.total_score ?? 0;
  const maxScore = status?.max_possible_score ?? 900;
  const achievementPct = maxScore > 0 ? ((totalScore / maxScore) * 100).toFixed(1) : "0.0";
  const cumulativeScore =
    typeof cumulative?.cumulative_score === "number" ? cumulative.cumulative_score : null;

  async function handleDownload() {
    if (!selected) return;
    setDownloadError(null);
    try {
      await downloadWithTicket(
        () => submissionsApi.issueDownloadTicket(selected.submission_id),
        detail?.original_filename ?? undefined,
      );
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : "첨부파일을 다운로드하지 못했습니다.");
    }
  }

  return (
    <>
      <PageMain>
        <MobileDashboard
          studentLabel={studentLabel}
          studentId={studentId}
          studentName={user?.name ?? "학생"}
          status={status}
          submissions={submissions}
          onRefresh={loadData}
        />
        <div className="flex flex-col gap-gutter-sm max-lg:hidden">
          <Breadcrumb items={["학생", "내 현황"]} />
          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex flex-wrap items-center gap-gutter-md">
              <PageTitle>{year} 마이스터 역량인증 현황</PageTitle>
              {cumulativeScore !== null ? (
                <Badge tone="info" className="tabular-nums">
                  3년 누적 {cumulativeScore}점
                </Badge>
              ) : null}
            </div>
            <div className="flex items-center gap-gutter-xs">
              <Link
                href="/student/evidence"
                className={buttonClass({
                  variant: "secondary",
                  size: "compact",
                  className: "gap-gutter-xs",
                })}
              >
                <Icon name="menu_book" className="text-[18px] text-primary" />
                증빙 내역
              </Link>
              <Button
                variant="primary"
                size="compact"
                onClick={() => open("evidence-submit", { data: { onSaved: loadData } })}
                className="gap-gutter-xs"
              >
                <Icon name="upload_file" className="text-[18px]" />
                증빙 제출
              </Button>
            </div>
          </div>
        </div>

        {error ? (
          <div
            role="alert"
            className="rounded-md bg-error-container text-error p-gutter-md font-body text-body-sm"
          >
            {error}
          </div>
        ) : null}

        <section
          aria-label="핵심 인증 지표"
          className="grid grid-cols-3 gap-gutter-md items-stretch max-lg:hidden"
        >
          <SummaryCard
            icon="workspace_premium"
            iconClass="bg-success-container text-success"
            title="총 인증 점수"
            caption={`미심사 ${status?.pending_count ?? 0}건`}
            badge={
              <Badge
                tone={
                  status?.cert_status === "달성"
                    ? "success"
                    : status?.cert_status === "검토중"
                      ? "info"
                      : "warning"
                }
                role="status"
                className="shrink-0 whitespace-nowrap"
              >
                {status?.cert_status ?? "조회 중"}
              </Badge>
            }
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-gutter-sm gap-y-gutter-xs tabular-nums whitespace-nowrap">
              <span className="flex items-baseline gap-gutter-xs">
                <span className="font-headline text-headline-lg text-on-surface">{totalScore}</span>
                <span className="font-body text-body-md text-on-surface-variant">
                  / {maxScore}점
                </span>
              </span>
              <span className="font-label text-label-md text-success">{achievementPct}% 달성</span>
            </div>
          </SummaryCard>
          <SummaryCard
            icon="volunteer_activism"
            iconClass="bg-info-container text-info"
            title="봉사시간"
            caption="졸업 권장 85h"
            badge={
              <Badge
                tone={(status?.volunteer_hours ?? 0) >= 85 ? "success" : "info"}
                className="shrink-0 whitespace-nowrap"
              >
                {(status?.volunteer_hours ?? 0) >= 85 ? "달성" : "진행중"}
              </Badge>
            }
          >
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex flex-wrap items-baseline justify-between gap-x-gutter-sm gap-y-gutter-xs tabular-nums whitespace-nowrap">
                <span className="flex items-baseline gap-gutter-xs">
                  <span className="font-headline text-headline-lg text-on-surface">
                    {status?.volunteer_hours ?? 0}
                  </span>
                  <span className="font-body text-body-md text-on-surface-variant">/ 85h</span>
                </span>
                <span className="font-label text-label-md text-primary">
                  {(((status?.volunteer_hours ?? 0) / 85) * 100).toFixed(1)}%
                </span>
              </div>
              <ProgressBar value={status?.volunteer_hours ?? 0} max={85} size="md" label="봉사시간 달성률" />
            </div>
          </SummaryCard>
          <SummaryCard
            icon="stars"
            iconClass="bg-primary-soft text-primary"
            title="상벌점 현황"
            caption={`누계 · 순수 ${(status?.net_point_total ?? 0) >= 0 ? "+" : ""}${status?.net_point_total ?? 0}점`}
            badge={
              <Badge
                tone={Math.abs(status?.demerit_total ?? 0) >= 10 ? "warning" : "success"}
                className="shrink-0 whitespace-nowrap"
              >
                {Math.abs(status?.demerit_total ?? 0) >= 10 ? "주의" : "양호"}
              </Badge>
            }
          >
            <dl className="grid grid-cols-2 gap-gutter-xs">
              <PointsCell
                label="상점"
                value={`+${Math.abs(status?.merit_total ?? 0)}`}
                className="text-success"
              />
              <PointsCell
                label="벌점"
                value={`−${Math.abs(status?.demerit_total ?? 0)}`}
                className="text-error"
              />
            </dl>
          </SummaryCard>
        </section>

        <section
          id="certification-areas"
          aria-label="5개 공식 인증 영역"
          className="scroll-mt-gutter-lg flex flex-col gap-gutter-sm max-lg:hidden"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-md text-on-surface">5개 영역별 인증 점수</h2>
            <div className="flex items-center gap-gutter-md">
              <DialogButton
                dialog="certificate-print"
                dialogData={{
                  studentId: studentId ?? undefined,
                  student: user?.name ?? "학생",
                  score: `${totalScore} / ${maxScore}`,
                  grade: status?.cert_status ?? "검토중",
                }}
                className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-primary hover:underline"
              >
                <Icon name="print" className="text-[18px]" />
                인증서 인쇄
              </DialogButton>
              <span className="font-body text-body-md text-on-surface-variant tabular-nums">
                합계 {totalScore} / {maxScore}점
              </span>
            </div>
          </div>
          <div className="grid grid-cols-5 gap-gutter-sm items-stretch">
            {(status?.areas ?? []).map((area, index) => (
              <article
                key={area.area_id}
                className="h-full bg-surface-container-lowest rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-sm"
              >
                <div className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between gap-gutter-xs">
                    <span className="font-label text-label-md text-on-surface-variant truncate">
                      {area.name}
                    </span>
                    <Badge
                      tone={
                        area.grade === "S"
                          ? "success"
                          : area.grade === "A"
                            ? "info"
                            : area.grade === "B"
                              ? "warning"
                              : "error"
                      }
                      size="sm"
                      className="shrink-0"
                    >
                      {area.grade || "미달성"}
                    </Badge>
                  </div>
                  <span className="font-title text-title-lg text-on-surface tabular-nums">
                    {area.score} / {area.max_score}점
                  </span>
                </div>
                <ProgressBar
                  value={area.score}
                  max={area.max_score || 1}
                  barClassName={areaBarClass(index)}
                />
                <p className="font-body text-body-sm text-on-surface-variant">
                  {area.status}
                  {area.pending_count > 0 ? ` · 대기 ${area.pending_count}` : ""}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section aria-label="증빙 제출 내역" className="flex flex-col gap-gutter-sm max-lg:hidden">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-on-surface">내 증빙 제출 내역</h2>
              <span className="font-label text-label-lg text-primary tabular-nums">
                {visibleRows.length}건
              </span>
            </div>
            <div className="flex items-center gap-gutter-sm">
              <select
                aria-label="영역 필터"
                value={areaFilter}
                onChange={(event) => setAreaFilter(event.target.value)}
                className="px-gutter-md py-gutter-xs rounded-md border-0 bg-surface-container-lowest font-body text-body-sm text-on-surface"
              >
                <option value="">전체 영역</option>
                {areaOptions.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
              <select
                aria-label="상태 필터"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="px-gutter-md py-gutter-xs rounded-md border-0 bg-surface-container-lowest font-body text-body-sm text-on-surface"
              >
                <option value="">전체 상태</option>
                <option value="제출완료">제출완료</option>
                <option value="검토중">검토중</option>
                <option value="인정완료">인정완료</option>
                <option value="보완요청">보완요청</option>
                <option value="반려">반려</option>
                <option value="이의신청">이의신청</option>
              </select>
            </div>
          </div>
          <div className="bg-surface-container-lowest rounded-lg overflow-hidden">
            <table className="w-full border-collapse text-left">
              <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                <tr>
                  {columns.map((item) => (
                    <th
                      key={item.caption}
                      scope="col"
                      className={cn(
                        "px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant",
                        item.className,
                      )}
                    >
                      {item.caption}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30">
                {loading ? (
                  <EmptyRow colSpan={6}>제출 내역을 불러오는 중...</EmptyRow>
                ) : visibleRows.length === 0 ? (
                  <EmptyRow colSpan={6}>조건에 맞는 증빙이 없습니다.</EmptyRow>
                ) : (
                  visibleRows.map((item) => (
                    <SelectableRow
                      key={item.submission_id}
                      selected={item.submission_id === selected?.submission_id}
                      onSelect={() => setSelectedId(item.submission_id)}
                    >
                      <td className="px-gutter-md py-gutter-md font-body text-body-md text-on-surface-variant whitespace-nowrap">
                        {item.area_name}
                      </td>
                      <td className="px-gutter-md py-gutter-md font-title text-title-md text-on-surface">
                        {item.item_name ?? `증빙 #${item.submission_id}`}
                      </td>
                      <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                        <Badge tone={submissionStatusTone(item.status_code, item.status)}>
                          {item.status}
                        </Badge>
                      </td>
                      <td className="px-gutter-md py-gutter-md font-title text-title-md text-on-surface text-right tabular-nums whitespace-nowrap">
                        {formatScore(item.score)}
                      </td>
                      <td className="px-gutter-md py-gutter-md font-body text-body-sm text-on-surface-variant text-right tabular-nums whitespace-nowrap">
                        {formatKstDate(item.created_at)}
                      </td>
                      <td className="px-gutter-md py-gutter-md text-right whitespace-nowrap">
                        <DialogButton
                          dialog="evidence-detail"
                          dialogData={{
                            submissionId: item.submission_id,
                            title: item.item_name ?? `증빙 #${item.submission_id}`,
                            area: item.area_name,
                            submittedAt: formatKstDate(item.created_at),
                            status: item.status,
                            statusTone: submissionStatusTone(item.status_code, item.status),
                            score: formatScore(item.score),
                            reviewer: "담당 교사",
                            fileName: "",
                            history: [],
                          }}
                          className="font-label text-label-lg text-primary hover:underline"
                        >
                          상세 보기
                        </DialogButton>
                      </td>
                    </SelectableRow>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </PageMain>

      <SidePanel label="상세 패널" className="lg:w-[380px] max-lg:hidden">
        {selected ? (
          <div className="flex flex-col gap-gutter-lg">
            <div className="flex items-start justify-between gap-gutter-sm pb-gutter-md border-b border-outline-variant/40">
              <div className="flex flex-col gap-gutter-xs min-w-0">
                <span className="font-label text-label-md text-on-surface-variant">
                  증빙 상세 정보
                </span>
                <h2 className="font-headline text-headline-lg text-on-surface text-balance">
                  {detail?.detail ?? selected.item_name ?? `증빙 #${selected.submission_id}`}
                </h2>
              </div>
              <Badge tone={submissionStatusTone(selected.status_code, selected.status)}>
                {selected.status}
              </Badge>
            </div>
            <div className="grid grid-cols-2 gap-gutter-md bg-surface-container-low rounded-lg p-gutter-md">
              <EvidenceMeta caption="인증 영역">{selected.area_name}</EvidenceMeta>
              <EvidenceMeta caption="점수">{formatScore(selected.score)}</EvidenceMeta>
              <EvidenceMeta caption="제출일">{formatKstDate(selected.created_at)}</EvidenceMeta>
              <EvidenceMeta caption="버전">v{detail?.version ?? selected.version}</EvidenceMeta>
            </div>
            {detail?.teacher_comment ? (
              <div className="rounded-lg bg-warning-container/70 p-gutter-md flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-on-warning-container">
                  담당 교사 의견
                </span>
                <p className="font-body text-body-md text-on-warning-container leading-relaxed">
                  {detail.teacher_comment}
                </p>
              </div>
            ) : null}
            {detail?.file_path ? (
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface-variant">첨부 파일</span>
                <div className="flex items-center justify-between gap-gutter-sm p-gutter-md rounded-md bg-surface-container-low">
                  <span className="font-body text-body-sm text-on-surface truncate">
                    {detail.original_filename ?? "첨부파일"}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleDownload()}
                    className="font-label text-label-md text-primary hover:underline shrink-0"
                  >
                    다운로드
                  </button>
                </div>
                {downloadError ? (
                  <p role="alert" className="font-body text-body-sm text-error">
                    {downloadError}
                  </p>
                ) : null}
              </div>
            ) : null}
            <div className="flex items-center gap-gutter-sm pt-gutter-md border-t border-outline-variant/40">
              {selected.status_code === 4 || selected.status_code === 5 ? (
                <Button
                  variant="neutral"
                  size="compact"
                  className="flex-1"
                  onClick={() =>
                    open("evidence-resubmit", {
                      data: {
                        submissionId: selected.submission_id,
                        version: detail?.version ?? selected.version,
                        title: detail?.detail ?? selected.item_name ?? undefined,
                        area: selected.area_name,
                        teacherComment: detail?.teacher_comment,
                        activityDate: detail?.activity_date,
                        onSaved: loadData,
                        onConflict: loadData,
                      },
                    })
                  }
                >
                  보완 재제출
                </Button>
              ) : null}
              {selected.status_code === 3 || selected.status_code === 4 ? (
                <DialogButton
                  dialog="appeal-create"
                  dialogData={{
                    submissionId: selected.submission_id,
                    version: detail?.version ?? selected.version,
                    title: detail?.detail ?? selected.item_name ?? undefined,
                    currentScore: selected.score,
                    onSaved: loadData,
                    onConflict: loadData,
                  }}
                  className="flex-1 inline-flex items-center justify-center px-gutter-md py-gutter-sm min-h-10 rounded-md bg-surface-container text-on-surface font-label text-label-lg hover:bg-surface-container-high"
                >
                  이의신청
                </DialogButton>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="h-full flex items-center justify-center text-center font-body text-body-sm text-on-surface-variant">
            왼쪽 목록에서 증빙을 선택해 상세 정보를 확인하세요.
          </div>
        )}
      </SidePanel>
    </>
  );
}

function EvidenceMeta({ caption, children }: { caption: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="font-label text-label-md text-on-surface-variant">{caption}</div>
      <div className="mt-0.5 font-title text-title-md text-on-surface tabular-nums">{children}</div>
    </div>
  );
}

function SummaryCard({
  icon,
  iconClass,
  title,
  caption,
  badge,
  children,
}: {
  icon: string;
  iconClass: string;
  title: string;
  caption: string;
  badge: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <article className="h-full bg-surface-container-lowest rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-sm">
      <div className="flex flex-col gap-gutter-sm">
        <header className="flex items-center justify-between gap-gutter-xs">
          <div
            className={cn(
              "w-8 h-8 rounded-md flex items-center justify-center shrink-0",
              iconClass,
            )}
          >
            <Icon name={icon} className="text-[18px]" />
          </div>
          {badge}
        </header>
        <div>
          <h2 className="font-title text-title-md text-on-surface">{title}</h2>
          <p className="font-body text-body-sm text-on-surface-variant">{caption}</p>
        </div>
      </div>
      <div className="pt-gutter-xs">{children}</div>
    </article>
  );
}

function PointsCell({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className: string;
}) {
  return (
    <div
      className={cn(
        "bg-surface-container-low rounded-md px-gutter-sm py-gutter-xs flex items-center justify-between gap-gutter-xs whitespace-nowrap min-w-0",
        className,
      )}
    >
      <dt className="font-label text-label-md">{label}</dt>
      <dd className="font-title text-title-lg tabular-nums">{value}</dd>
    </div>
  );
}

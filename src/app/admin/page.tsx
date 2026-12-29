"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { PageMain, PageTitle } from "@/components/shell/page-layout";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { ProgressBar } from "@/components/ui/progress-bar";
import {
  adminApi,
  ApiError,
  apiGetEnvelope,
  useAcademicYear,
} from "@/lib/api";
import { auditActionLabel } from "@/lib/audit-labels";
import { cn } from "@/lib/cn";
import { useLatestRequest } from "@/lib/hooks/use-latest-request";

type AuditLogRow = {
  log_id: number;
  action_type: string;
  actor_name?: string | null;
  actor_id?: string | null;
  target_name?: string | null;
  created_at?: string;
};

function actionTone(action: string): BadgeTone {
  if (action.includes("DELETE") || action.includes("PURGE") || action.includes("DEMERIT")) {
    return "error";
  }
  if (action.includes("ROLE") || action.includes("PERMISSION") || action.includes("SUBMISSION")) {
    return "primary";
  }
  if (action.includes("PROMOTION") || action.includes("NEIS")) {
    return "info";
  }
  return "serenity";
}

function formatKst(raw?: string): string {
  if (!raw) return "—";
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return "—";
  return dt.toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

/** 대시보드의 구역마다 따로 불러온다. load가 바뀌면 이전 조건의 값은 바로 치운다. */
function useSection<T>(load: () => Promise<T>, failureMessage: string) {
  const begin = useLatestRequest();
  const [result, setResult] = useState<{
    source: () => Promise<T>;
    data: T | null;
    error: string | null;
  } | null>(null);

  const run = useCallback(async () => {
    const isCurrent = begin();
    try {
      const data = await load();
      if (isCurrent()) setResult({ source: load, data, error: null });
    } catch (err) {
      if (!isCurrent()) return;
      const error = err instanceof ApiError ? err.message : failureMessage;
      setResult({ source: load, data: null, error });
    }
  }, [begin, load, failureMessage]);

  useEffect(() => {
    void Promise.resolve().then(run);
  }, [run]);

  const current = result?.source === load ? result : null;
  return {
    data: current?.data ?? null,
    error: current?.error ?? null,
    reload: () => {
      setResult(null);
      void run();
    },
  };
}

function fetchRecentLogs() {
  return apiGetEnvelope<AuditLogRow[]>("/admin/audit-logs", {
    page: 1,
    size: 5,
    masked: true,
    sort_by: "created_at",
    sort_direction: "desc",
  }).then((res) => (Array.isArray(res.data) ? res.data : []));
}

export default function AdminDashboardPage() {
  const { year } = useAcademicYear();
  const { open } = useDialog();

  const overview = useSection(
    useCallback(() => adminApi.overview({ year }), [year]),
    "인증 현황을 불러오지 못했습니다.",
  );
  const classes = useSection(
    useCallback(() => adminApi.neisClasses({ year }), [year]),
    "학급 현황을 불러오지 못했습니다.",
  );
  const logs = useSection(fetchRecentLogs, "최근 활동을 불러오지 못했습니다.");

  const totalStudents = overview.data?.total_students ?? 0;
  const certifiable = overview.data?.certifiable_count ?? 0;
  const certifiedPercent =
    totalStudents > 0 ? Math.round((certifiable / totalStudents) * 100) : 0;

  const sortedAreas = [...(overview.data?.area_stats ?? [])].sort(
    (a, b) => a.pass_rate - b.pass_rate,
  );

  const gradeCounts = [1, 2, 3].map((grade) => {
    const matched = (classes.data ?? []).filter((c) => c.grade === grade);
    return {
      grade,
      classCount: matched.length,
      studentCount: matched.reduce((sum, c) => sum + (c.student_count ?? 0), 0),
    };
  });

  return (
    <PageMain>
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm lg:gap-gutter-md">
        <PageTitle>대시보드</PageTitle>
        <div className="max-lg:w-full max-lg:grid max-lg:grid-cols-2 lg:flex lg:items-center gap-gutter-sm">
          <Button
            variant="secondary"
            size="compact"
            dialog="stats-export"
            smallOnMobile
            className="max-lg:min-h-10"
          >
            <Icon name="download" className="text-[16px] lg:text-[18px] text-primary" />
            통계 내보내기
          </Button>
          <Button
            variant="secondary"
            size="compact"
            onClick={() =>
              open("score-recalculate", { data: { year, onSaved: overview.reload } })
            }
            smallOnMobile
            className="max-lg:min-h-10"
          >
            <Icon name="refresh" className="text-[16px] lg:text-[18px] text-primary" />
            점수 재계산
          </Button>
        </div>
      </div>

      <Card aria-label="전교생 인증 요약" className="gap-gutter-sm lg:gap-gutter-md">
        {overview.error ? (
          <SectionError message={overview.error} onRetry={overview.reload} />
        ) : !overview.data ? (
          <SectionNote>{year}학년도 인증 현황을 불러오는 중...</SectionNote>
        ) : totalStudents === 0 ? (
          <SectionNote>
            {year}학년도에 등록된 학생이 없습니다. 일괄 등록이나 사용자·명단에서 학생을 먼저
            등록하세요.
          </SectionNote>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm lg:gap-gutter-md">
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface-variant">
                  {year}학년도 전체 인증 가능 현황
                </span>
                <h2 className="font-headline text-headline-md text-on-surface tabular-nums">
                  전교생 {totalStudents}명 중 {certifiable}명 인증 가능 · {certifiedPercent}%
                </h2>
              </div>
              <div className="w-full lg:w-64">
                <ProgressBar value={certifiedPercent} size="lg" />
              </div>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm">
              <KpiCard label="재적 학생" value={totalStudents} />
              <KpiCard label="인증 가능" value={certifiable} valueClass="text-primary" />
              <KpiCard label="판정 전" value={overview.data.reviewing_count} />
              <KpiCard
                label="보완 필요"
                value={overview.data.unmet_count}
                valueClass="text-warning"
              />
            </div>
          </>
        )}
      </Card>

      <div className="grid lg:grid-cols-2 gap-gutter-md items-stretch">
        {overview.error ? null : (
          <Card aria-label="영역별 통과율" className="gap-gutter-sm lg:gap-gutter-md">
            <CardHeader title="영역별 통과율">
              <span className="font-label text-label-md text-on-surface-variant">낮은 순</span>
            </CardHeader>
            {!overview.data ? (
              <SectionNote>영역별 통과율을 불러오는 중...</SectionNote>
            ) : sortedAreas.length === 0 ? (
              <SectionNote>집계된 영역이 없습니다.</SectionNote>
            ) : (
              <ul className="flex flex-col gap-gutter-sm">
                {sortedAreas.map(({ area_name, pass_rate }, index) => {
                  const pct = Math.max(0, Math.min(100, pass_rate));
                  const isLowest = index === 0 && pct < 100;
                  return (
                    <li key={area_name} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <span className="font-body text-body-md text-on-surface">{area_name}</span>
                        <span
                          className={cn(
                            "font-label lg:font-title text-label-lg lg:text-title-md tabular-nums",
                            isLowest ? "text-warning" : "text-on-surface",
                          )}
                        >
                          {pass_rate.toFixed(1)}%
                        </span>
                      </div>
                      <ProgressBar
                        value={pct}
                        size="md"
                        barClassName={isLowest ? "bg-warning" : undefined}
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        )}

        <Card aria-label="학년별 학급 현황" className="gap-gutter-sm lg:gap-gutter-md">
          <CardHeader title="학년별 학급 현황" divided={false}>
            <Link
              href="/admin/import"
              className="min-h-10 inline-flex items-center font-label text-label-md text-primary hover:underline"
            >
              일괄 등록
            </Link>
          </CardHeader>
          {classes.error ? (
            <SectionError message={classes.error} onRetry={classes.reload} />
          ) : !classes.data ? (
            <SectionNote>학급 현황을 불러오는 중...</SectionNote>
          ) : (
            <div className="flex flex-col gap-gutter-xs">
              {gradeCounts.map(({ grade, classCount, studentCount }) => (
                <div
                  key={grade}
                  className="rounded-sm bg-surface-container-low p-gutter-sm flex items-center justify-between gap-gutter-sm"
                >
                  <span className="font-label text-label-lg text-on-surface">{grade}학년</span>
                  <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                    {classCount > 0
                      ? `${classCount}학급 · 학생 ${studentCount}명`
                      : "등록된 학급 없음"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card aria-label="최근 시스템 활동" className="gap-gutter-sm lg:gap-gutter-md">
        <CardHeader title="최근 시스템 활동">
          <Link
            href="/admin/audit"
            className="min-h-10 inline-flex items-center font-label text-label-md text-primary hover:underline"
          >
            전체 감사 로그
          </Link>
        </CardHeader>
        {logs.error ? (
          <SectionError message={logs.error} onRetry={logs.reload} />
        ) : !logs.data ? (
          <SectionNote>최근 활동을 불러오는 중...</SectionNote>
        ) : logs.data.length === 0 ? (
          <SectionNote>아직 기록된 활동이 없습니다.</SectionNote>
        ) : (
          <ul className="divide-y divide-outline-variant/30">
            {logs.data.map((entry) => (
              <li
                key={entry.log_id}
                className="py-gutter-xs lg:py-gutter-sm flex items-center justify-between gap-gutter-sm"
              >
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <Badge tone={actionTone(entry.action_type)} className="shrink-0">
                    {auditActionLabel(entry.action_type)}
                  </Badge>
                  <span className="font-body text-body-md text-on-surface truncate">
                    {entry.actor_name ?? entry.actor_id ?? "시스템"}
                    {entry.target_name ? ` · ${entry.target_name}` : ""}
                  </span>
                </div>
                <span className="font-label text-label-md text-on-surface-variant tabular-nums shrink-0">
                  {formatKst(entry.created_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </PageMain>
  );
}

function SectionNote({ children }: { children: React.ReactNode }) {
  return <p className="font-body text-body-sm text-on-surface-variant">{children}</p>;
}

function SectionError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="rounded-md bg-error-container border border-error/15 px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md text-error font-body text-body-sm"
    >
      <span className="flex items-center gap-gutter-sm min-w-0">
        <Icon name="error" className="text-[18px] shrink-0" />
        <span className="min-w-0 break-words">{message}</span>
      </span>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center justify-center gap-1.5 shrink-0 min-h-9 px-gutter-md rounded-full border border-error/25 bg-error/10 hover:bg-error/15 text-error font-label text-label-md whitespace-nowrap transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-error"
      >
        <Icon name="refresh" className="text-[16px]" />
        다시 시도
      </button>
    </div>
  );
}

function KpiCard({
  label,
  value,
  valueClass,
}: {
  label: string;
  value: number;
  valueClass?: string;
}) {
  return (
    <div className="rounded-md bg-surface-container-low p-gutter-md flex flex-col gap-1">
      <span className="font-label text-label-md text-on-surface-variant">{label}</span>
      <span className={cn("font-headline text-headline-md tabular-nums text-on-surface", valueClass)}>
        {value}명
      </span>
    </div>
  );
}

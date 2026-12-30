"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  filterSelectClass,
  GradeClassFilter,
  useGradeClassFilter,
} from "@/app/teacher/students/class-filter";
import {
  filterAndSortRoster,
  formatStudentCode,
  loadStudents,
  type ClassStudentRow,
  type RosterSortKey,
  type SortDirection,
} from "@/app/teacher/students/students";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { PageMain, PageTitle } from "@/components/shell/page-layout";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { Pagination } from "@/components/ui/pagination";
import { ProgressBar } from "@/components/ui/progress-bar";
import {
  adminApi,
  ApiError,
  apiGetEnvelope,
  useAcademicYear,
} from "@/lib/api";
import { auditActionLabel } from "@/lib/audit-labels";
import {
  certStatusText,
  certStatusTone,
  formatHours,
  formatScore,
} from "@/lib/certification";
import { cn } from "@/lib/cn";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";
import { useLatestRequest } from "@/lib/hooks/use-latest-request";
import { usePagedList } from "@/lib/hooks/use-paged-list";

type StatusCardFilter = "ALL" | "CERTIFIABLE" | "REVIEWING" | "UNMET";

function matchesSummaryFilter(row: ClassStudentRow, filter: StatusCardFilter): boolean {
  if (filter === "ALL") return true;
  const text = certStatusText(row.cert_status);
  if (filter === "CERTIFIABLE") return text === "인증 가능" || row.cert_status === "달성";
  if (filter === "REVIEWING") return text === "판정 전";
  return text === "보완 필요" || row.cert_status === "미달성" || row.cert_status === "미달";
}

const summaryFilterLabels: Record<StatusCardFilter, string> = {
  ALL: "재적 학생",
  CERTIFIABLE: "인증 가능",
  REVIEWING: "판정 전",
  UNMET: "보완 필요",
};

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
  const [statusFilter, setStatusFilter] = useState<StatusCardFilter | null>(null);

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
              <KpiCard
                label="재적 학생"
                value={totalStudents}
                selected={statusFilter === "ALL"}
                onClick={() => setStatusFilter((prev) => (prev === "ALL" ? null : "ALL"))}
              />
              <KpiCard
                label="인증 가능"
                value={certifiable}
                valueClass="text-primary"
                selected={statusFilter === "CERTIFIABLE"}
                onClick={() =>
                  setStatusFilter((prev) => (prev === "CERTIFIABLE" ? null : "CERTIFIABLE"))
                }
              />
              <KpiCard
                label="판정 전"
                value={overview.data.reviewing_count}
                selected={statusFilter === "REVIEWING"}
                onClick={() =>
                  setStatusFilter((prev) => (prev === "REVIEWING" ? null : "REVIEWING"))
                }
              />
              <KpiCard
                label="보완 필요"
                value={overview.data.unmet_count}
                valueClass="text-warning"
                selected={statusFilter === "UNMET"}
                onClick={() => setStatusFilter((prev) => (prev === "UNMET" ? null : "UNMET"))}
              />
            </div>
            {statusFilter ? (
              <FilteredSummaryRoster
                year={year}
                filter={statusFilter}
                onClose={() => setStatusFilter(null)}
              />
            ) : null}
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
              명단 등록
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
  selected,
  onClick,
}: {
  label: string;
  value: number;
  valueClass?: string;
  selected?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "rounded-md bg-surface-container-low p-gutter-md flex flex-col gap-1 text-left transition-colors duration-state-change border cursor-pointer",
        "hover:bg-surface-container focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary",
        selected ? "border-primary bg-primary-soft/40" : "border-transparent",
      )}
    >
      <span className="font-label text-label-md text-on-surface-variant flex items-center justify-between w-full">
        <span>{label}</span>
        <Icon
          name={selected ? "expand_less" : "expand_more"}
          className="text-[16px] text-on-surface-variant"
        />
      </span>
      <span className={cn("font-headline text-headline-md tabular-nums text-on-surface", valueClass)}>
        {value}명
      </span>
    </button>
  );
}

const rosterColumns: Array<{
  key: RosterSortKey;
  label: string;
  defaultDir: SortDirection;
}> = [
  { key: "student_number", label: "학번", defaultDir: "asc" },
  { key: "name", label: "이름", defaultDir: "asc" },
  { key: "total_score", label: "총점", defaultDir: "desc" },
  { key: "pending_submissions", label: "심사 대기", defaultDir: "desc" },
  { key: "volunteer_hours", label: "봉사시간", defaultDir: "desc" },
  { key: "net_demerit", label: "순벌점", defaultDir: "desc" },
  { key: "cert_status", label: "인증 상태", defaultDir: "asc" },
];

function FilteredSummaryRoster({
  year,
  filter,
  onClose,
}: {
  year: number;
  filter: StatusCardFilter;
  onClose: () => void;
}) {
  const { data, error, isLoading, reload } = useKeyedLoad(`admin-summary-roster:${year}`, () =>
    loadStudents(year, "student_number"),
  );
  const all = data?.items ?? [];
  const gradeClassFilter = useGradeClassFilter(all);
  const [query, setQuery] = useState("");
  const [certSubFilter, setCertSubFilter] = useState<StatusCardFilter>("ALL");
  const [pendingOnly, setPendingOnly] = useState(false);
  const [minDemerit, setMinDemerit] = useState(0);
  const [sortKey, setSortKey] = useState<RosterSortKey>("student_number");
  const [sortDir, setSortDir] = useState<SortDirection>("asc");

  const effectiveStatusFilter = filter === "ALL" ? certSubFilter : filter;
  const statusFiltered = all.filter((row) => matchesSummaryFilter(row, effectiveStatusFilter));
  const students = filterAndSortRoster(statusFiltered, {
    grades: gradeClassFilter.grades,
    classNos: gradeClassFilter.classNos,
    onlyPending: pendingOnly,
    minDemerit,
    query,
    sortKey,
    sortDir,
  });
  const { rows, page, totalPages, setPage } = usePagedList(
    students,
    [
      year,
      filter,
      gradeClassFilter.value,
      certSubFilter,
      pendingOnly ? "1" : "0",
      minDemerit,
      query,
      sortKey,
      sortDir,
    ].join("|"),
  );

  function handleColumnSort(key: RosterSortKey, defaultDir: SortDirection) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(defaultDir);
    }
  }

  const hasExtraFilters =
    Boolean(query.trim()) ||
    gradeClassFilter.grades.length > 0 ||
    gradeClassFilter.classNos.length > 0 ||
    (filter === "ALL" && certSubFilter !== "ALL") ||
    pendingOnly ||
    minDemerit > 0 ||
    sortKey !== "student_number" ||
    sortDir !== "asc";

  return (
    <div className="mt-gutter-sm pt-gutter-md border-t border-outline-variant/40 flex flex-col gap-gutter-sm">
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-xs">
          <h3 className="font-title text-title-md text-on-surface">
            {summaryFilterLabels[filter]} 명단
          </h3>
          {!isLoading && data ? (
            <Badge tone="neutral">{students.length}명</Badge>
          ) : null}
        </div>
        <div className="flex items-center gap-gutter-xs">
          {hasExtraFilters ? (
            <Button
              variant="text"
              size="compact"
              onClick={() => {
                setQuery("");
                gradeClassFilter.clearGrades();
                gradeClassFilter.clearClassNos();
                setCertSubFilter("ALL");
                setPendingOnly(false);
                setMinDemerit(0);
                setSortKey("student_number");
                setSortDir("asc");
              }}
            >
              조건 초기화
            </Button>
          ) : null}
          <Button variant="text" size="compact" onClick={onClose} className="gap-1">
            <Icon name="close" className="text-[16px]" />
            접기
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-gutter-sm">
        <GradeClassFilter filter={gradeClassFilter} className="max-lg:w-full" />
        {filter === "ALL" ? (
          <select
            aria-label="인증 상태 필터"
            className={cn(filterSelectClass, "max-lg:flex-1")}
            value={certSubFilter}
            onChange={(event) => setCertSubFilter(event.target.value as StatusCardFilter)}
          >
            <option value="ALL">모든 인증 상태</option>
            <option value="CERTIFIABLE">인증 가능</option>
            <option value="REVIEWING">판정 전</option>
            <option value="UNMET">보완 필요</option>
          </select>
        ) : null}
        <select
          aria-label="순벌점 필터"
          className={cn(filterSelectClass, "max-lg:flex-1")}
          value={String(minDemerit)}
          onChange={(event) => setMinDemerit(Number(event.target.value))}
        >
          <option value="0">전체 벌점</option>
          <option value="1">순벌점 1점 이상</option>
          <option value="10">순벌점 10점 이상</option>
          <option value="20">순벌점 20점 이상</option>
        </select>
        <label className="inline-flex items-center gap-1.5 min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface cursor-pointer select-none">
          <input
            type="checkbox"
            checked={pendingOnly}
            onChange={(event) => setPendingOnly(event.target.checked)}
            className="rounded-xs border-outline-variant text-primary focus:ring-primary"
          />
          심사 대기만
        </label>
        <select
          aria-label="정렬 기준"
          className={cn(filterSelectClass, "max-lg:flex-1")}
          value={sortKey}
          onChange={(event) => {
            const nextKey = event.target.value as RosterSortKey;
            const col = rosterColumns.find((c) => c.key === nextKey);
            setSortKey(nextKey);
            setSortDir(col?.defaultDir ?? "asc");
          }}
        >
          {rosterColumns.map((col) => (
            <option key={col.key} value={col.key}>
              {col.label}순
            </option>
          ))}
        </select>
        <button
          type="button"
          aria-label={`정렬 방향 (${sortDir === "asc" ? "오름차순" : "내림차순"})`}
          onClick={() => setSortDir((prev) => (prev === "asc" ? "desc" : "asc"))}
          className="inline-flex items-center gap-1 min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest hover:bg-surface-container-low font-body text-body-sm text-on-surface transition-colors cursor-pointer"
        >
          <Icon
            name={sortDir === "asc" ? "arrow_upward" : "arrow_downward"}
            className="text-[16px] text-primary"
          />
          {sortDir === "asc" ? "오름차순" : "내림차순"}
        </button>
        <div className="relative flex-1 min-w-44">
          <Icon
            name="search"
            className="text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="이름 또는 학번 검색"
            aria-label="이름 또는 학번 검색"
            className="w-full min-h-10 pl-9 pr-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:ring-2 focus:ring-primary"
          />
        </div>
      </div>

      {error ? (
        <SectionError message={error} onRetry={reload} />
      ) : isLoading && !data ? (
        <SectionNote>학생 명단을 불러오는 중...</SectionNote>
      ) : rows.length === 0 ? (
        <SectionNote>해당 조건에 맞는 학생이 없습니다.</SectionNote>
      ) : (
        <>
          <div className="overflow-x-auto rounded-md border border-outline-variant/40">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-outline-variant/40 bg-surface-container-low font-label text-label-md text-on-surface-variant">
                  {rosterColumns.map((col) => {
                    const isActive = sortKey === col.key;
                    return (
                      <th
                        key={col.key}
                        scope="col"
                        aria-sort={
                          isActive ? (sortDir === "asc" ? "ascending" : "descending") : "none"
                        }
                        className="px-gutter-sm py-gutter-sm whitespace-nowrap"
                      >
                        <button
                          type="button"
                          onClick={() => handleColumnSort(col.key, col.defaultDir)}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-xs hover:text-on-surface focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary cursor-pointer",
                            isActive && "text-primary font-semibold",
                          )}
                        >
                          <span>{col.label}</span>
                          <Icon
                            name={
                              isActive
                                ? sortDir === "asc"
                                  ? "arrow_upward"
                                  : "arrow_downward"
                                : "unfold_more"
                            }
                            className={cn(
                              "text-[15px]",
                              isActive ? "text-primary" : "text-on-surface-variant/60",
                            )}
                          />
                        </button>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30 font-body text-body-md text-on-surface tabular-nums">
                {rows.map((student) => (
                  <tr key={student.student_id} className="hover:bg-surface-container-low/60">
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      {formatStudentCode(student.grade, student.class_no, student.number)}
                    </td>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap font-medium">
                      {student.name}
                    </td>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      {formatScore(student.total_score)}
                    </td>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      {student.pending_submissions}건
                    </td>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      {formatHours(student.volunteer_hours)}
                    </td>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      {formatScore(student.net_demerit)}
                    </td>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <Badge tone={certStatusTone(student.cert_status)}>
                        {certStatusText(student.cert_status)}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalPages={totalPages} onChange={setPage} />
        </>
      )}
    </div>
  );
}

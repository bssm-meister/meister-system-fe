"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Breadcrumb } from "@/components/shell/breadcrumb";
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
import type { AdminOverview, SchoolClass } from "@/lib/api/endpoints/admin";
import { cn } from "@/lib/cn";

type AuditLogRow = {
  log_id: number;
  action_type: string;
  actor_name?: string | null;
  actor_id?: string | null;
  target_type?: string | null;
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
  if (Number.isNaN(dt.getTime())) return raw;
  return dt.toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function AdminDashboardContent() {
  const { year } = useAcademicYear();
  const { open } = useDialog();

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [classesLoading, setClassesLoading] = useState(true);
  const [classesError, setClassesError] = useState<string | null>(null);
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setClassesLoading(true);
    setClassesError(null);
    try {
      const ov = await adminApi.overview({ year });
      setOverview(ov);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "학교 총괄 현황을 불러오지 못했습니다.",
      );
    } finally {
      setIsLoading(false);
    }

    // 보조 데이터는 실패해도 대시보드 전체를 막지 않는다.
    void adminApi
      .neisClasses({ year })
      .then((rows) => {
        setClasses(Array.isArray(rows) ? rows : []);
        setClassesError(null);
      })
      .catch((err) => {
        setClasses([]);
        setClassesError(
          err instanceof ApiError ? err.message : "학급 현황을 불러오지 못했습니다.",
        );
      })
      .finally(() => setClassesLoading(false));

    void apiGetEnvelope<AuditLogRow[]>("/admin/audit-logs", {
      page: 1,
      size: 5,
      masked: true,
      sort_by: "created_at",
      sort_direction: "desc",
    })
      .then((res) => setLogs(Array.isArray(res.data) ? res.data : []))
      .catch(() => setLogs([]));
  }, [year]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const totalStudents = overview?.total_students ?? 0;
  const certifiable = overview?.certifiable_count ?? 0;
  const reviewing = overview?.reviewing_count ?? 0;
  const unmet = overview?.unmet_count ?? 0;
  const certifiedPercent =
    totalStudents > 0 ? Math.round((certifiable / totalStudents) * 100) : 0;

  const sortedAreas = [...(overview?.area_stats ?? [])].sort(
    (a, b) => a.pass_rate - b.pass_rate,
  );

  const gradeCounts = [1, 2, 3].map((grade) => {
    const matched = classes.filter((c) => c.grade === grade);
    return {
      grade,
      classCount: matched.length,
      studentCount: matched.reduce((sum, c) => sum + (c.student_count ?? 0), 0),
    };
  });

  return (
    <PageMain>
      <div className="flex flex-col gap-gutter-sm">
        <Breadcrumb items={["관리자", "대시보드"]} />
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm lg:gap-gutter-md">
          <PageTitle mobileTitle="학교 전체 현황" mobileCaption={`관리자 · ${year} 학년도`}>
            대시보드
          </PageTitle>
          <div className="max-lg:w-full max-lg:grid max-lg:grid-cols-2 lg:flex lg:items-center gap-gutter-sm">
            <Button
              variant="secondary"
              size="compact"
              onClick={() => open("stats-export")}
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
                open("score-recalculate", {
                  data: { year, onSaved: () => void loadData() },
                })
              }
              smallOnMobile
              className="max-lg:min-h-10"
            >
              <Icon name="refresh" className="text-[16px] lg:text-[18px] text-primary" />
              전교생 점수 재계산
            </Button>
          </div>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-md bg-error-container border border-error/15 px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md text-error font-body text-body-sm"
        >
          <span className="flex items-center gap-gutter-sm min-w-0">
            <Icon name="error" className="text-[18px] shrink-0" />
            <span className="truncate">{error}</span>
          </span>
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center justify-center gap-1.5 shrink-0 min-h-9 px-gutter-md rounded-full border border-error/25 bg-error/10 hover:bg-error/15 text-error font-label text-label-md whitespace-nowrap transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-error"
          >
            <Icon name="refresh" className="text-[16px]" />
            다시 시도
          </button>
        </div>
      ) : null}

      <section
        aria-label="전교생 인증 현황"
        className="rounded-md bg-primary-container text-on-primary-container p-gutter-md flex flex-col gap-gutter-sm lg:hidden"
      >
        <div className="flex items-center justify-between gap-gutter-sm">
          <span className="font-label text-label-md">{year}학년도 전체 인증 가능 현황</span>
          <span className="font-title text-title-lg tabular-nums">
            {isLoading ? "—" : `${certifiedPercent}%`}
          </span>
        </div>
        <p className="font-headline text-headline-md tabular-nums">
          {isLoading
            ? "불러오는 중..."
            : `전교생 ${totalStudents}명 중 ${certifiable}명 인증 가능`}
        </p>
        <div className="h-2.5 rounded-full bg-surface-container-lowest/40 overflow-hidden">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${certifiedPercent}%` }}
          />
        </div>
      </section>

      <Card aria-label="전교생 인증 요약" className="gap-gutter-sm lg:gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-variant">
              {year}학년도 전체 인증 가능 현황
            </span>
            <h2 className="font-headline text-headline-md text-on-surface tabular-nums">
              {isLoading
                ? "현황 데이터를 불러오는 중..."
                : `전교생 ${totalStudents}명 중 ${certifiable}명 인증 가능 · ${certifiedPercent}%`}
            </h2>
          </div>
          <div className="w-full lg:w-64 flex flex-col gap-1 max-lg:hidden">
            <ProgressBar value={certifiedPercent} size="lg" />
            <div className="flex justify-between font-label text-label-md text-on-surface-variant tabular-nums">
              <span>인증 가능 {certifiable}명</span>
              <span>목표 100%</span>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm">
          <KpiCard label="재적 학생" value={isLoading ? "—" : `${totalStudents}명`} />
          <KpiCard
            label="인증 가능"
            value={isLoading ? "—" : `${certifiable}명`}
            valueClass="text-primary"
          />
          <KpiCard label="검토중" value={isLoading ? "—" : `${reviewing}명`} />
          <KpiCard
            label="보완 필요"
            value={isLoading ? "—" : `${unmet}명`}
            valueClass="text-warning"
          />
        </div>
      </Card>

      <div className="grid lg:grid-cols-2 gap-gutter-md items-stretch">
        <Card aria-label="영역별 통과율" className="gap-gutter-sm lg:gap-gutter-md">
          <CardHeader title="영역별 통과율">
            <span className="font-label text-label-md text-on-surface-variant">낮은 순</span>
          </CardHeader>
          {sortedAreas.length === 0 ? (
            <p className="font-body text-body-sm text-on-surface-variant">
              {isLoading ? "영역별 통계를 불러오는 중..." : "집계된 영역 데이터가 없습니다."}
            </p>
          ) : (
            <ul className="flex flex-col gap-gutter-sm">
              {sortedAreas.map(({ area_name, pass_rate }, index) => {
                const pct = Math.max(0, Math.min(100, Math.round(pass_rate)));
                return (
                  <li key={area_name} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <span className="font-body text-body-md text-on-surface">{area_name}</span>
                      <span
                        className={cn(
                          "font-label lg:font-title text-label-lg lg:text-title-md tabular-nums",
                          index === 0 && pct < 100 ? "text-warning" : "text-on-surface",
                        )}
                      >
                        {pass_rate.toFixed(1)}%
                      </span>
                    </div>
                    <ProgressBar
                      value={pct}
                      max={100}
                      size="md"
                      barClassName={index === 0 && pct < 100 ? "bg-warning" : "bg-primary"}
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card aria-label="학년별 학급 현황" className="gap-gutter-sm lg:gap-gutter-md">
          <CardHeader title="학년별 학급 현황" divided={false}>
            <Link
              href="/admin/import"
              className="font-label text-label-md text-primary hover:underline"
            >
              일괄 등록
            </Link>
          </CardHeader>
          {classesError ? (
            <div
              role="alert"
              className="rounded-sm bg-error-container p-gutter-sm font-body text-body-sm text-error"
            >
              {classesError}
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-xs">
              {gradeCounts.map(({ grade, classCount, studentCount }) => (
                <div
                  key={grade}
                  className="rounded-sm bg-surface-container-low p-gutter-sm flex items-center justify-between gap-gutter-sm"
                >
                  <span className="font-label text-label-lg text-on-surface">{grade}학년</span>
                  <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                    {classesLoading
                      ? "불러오는 중..."
                      : classCount > 0
                        ? `${classCount}학급 · 등록 ${studentCount}명`
                        : "조회 정보 없음"}
                  </span>
                </div>
              ))}
            </div>
          )}
          <div
            role="note"
            className="rounded-md bg-surface-container-low p-gutter-md flex items-start gap-gutter-sm mt-auto"
          >
            <Icon name="info" className="text-[18px] text-primary mt-0.5 shrink-0" />
            <p className="font-body text-body-sm text-on-surface-variant text-pretty">
              상세 학년별 인증 통계 파일은 상단의 &lsquo;통계 내보내기&rsquo;에서 XLSX·PDF·CSV로
              확인할 수 있습니다.
            </p>
          </div>
        </Card>
      </div>

      <Card aria-label="최근 시스템 활동" className="gap-gutter-sm lg:gap-gutter-md">
        <CardHeader title="최근 시스템 활동">
          <Link
            href="/admin/audit"
            className="font-label text-label-md text-primary hover:underline"
          >
            전체 감사 로그
          </Link>
        </CardHeader>
        {logs.length === 0 ? (
          <p className="font-body text-body-sm text-on-surface-variant">
            최근 감사 로그가 없습니다.
          </p>
        ) : (
          <ul className="divide-y divide-outline-variant/30">
            {logs.map((entry) => (
              <li
                key={entry.log_id}
                className="py-gutter-xs lg:py-gutter-sm flex items-center justify-between gap-gutter-sm"
              >
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <Badge tone={actionTone(entry.action_type)} className="shrink-0 font-mono!">
                    {entry.action_type}
                  </Badge>
                  <span className="font-body text-body-md text-on-surface truncate">
                    {entry.actor_name ?? entry.actor_id ?? "시스템"}
                    {entry.target_name ? ` · ${entry.target_name}` : entry.target_type ? ` · ${entry.target_type}` : ""}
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

function KpiCard({
  label,
  value,
  valueClass,
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="rounded-md bg-surface-container-low p-gutter-md flex flex-col gap-1">
      <span className="font-label text-label-md text-on-surface-variant">{label}</span>
      <span className={cn("font-headline text-headline-md tabular-nums text-on-surface", valueClass)}>
        {value}
      </span>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<PageMain>대시보드를 불러오는 중...</PageMain>}>
      <AdminDashboardContent />
    </Suspense>
  );
}

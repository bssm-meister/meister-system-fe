"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageTitle } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { ProgressBar } from "@/components/ui/progress-bar";
import { StatCard, type Stat } from "@/components/ui/stat-card";
import { submissionsApi, teacherApi, useAcademicYear, useAuth } from "@/lib/api";
import type { SubmissionListRow } from "@/lib/api/endpoints/submissions";
import { formatKstDate, submissionStatusTone } from "@/app/student/certification";
import { formatTeacherCaption } from "./class-info";

type DashboardMetrics = {
  academic_year: number;
  pending_submissions_count: number;
  appeals_count: number;
  pending_volunteer_plans_count: number;
  pending_volunteer_records_count: number;
  threshold_alert_students_count: number;
  class_achievement_rate: number;
};

type MonthlyRate = {
  month: number;
  evaluated: number;
  total: number;
  rate: number;
  isClosed: boolean;
};

export function TeacherDashboardClient() {
  const { user } = useAuth();
  const { year } = useAcademicYear();
  const { open } = useDialog();

  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [monthlyRates, setMonthlyRates] = useState<MonthlyRate[]>([]);
  const [recentSubmissions, setRecentSubmissions] = useState<SubmissionListRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const canViewMonthlyEvaluations = user?.grade === 3;

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [res, subRes] = await Promise.all([
        teacherApi.dashboard({ year }) as unknown as Promise<DashboardMetrics>,
        submissionsApi
          .list({ year, page: 1, size: 20 })
          .catch(() => null),
      ]);
      setMetrics(res);
      setRecentSubmissions(Array.isArray(subRes?.data) ? subRes.data : []);

      if (canViewMonthlyEvaluations) {
        const monthChecks = await Promise.all(
          [3, 4, 5, 6, 7].map(async (month) => {
            try {
              const evalData = (await teacherApi.monthlyEvaluations({
                year,
                month,
              })) as {
                total_students?: number;
                evaluated_count?: number;
                is_closed?: boolean;
              };
              const total = evalData.total_students ?? 0;
              const evaluated = evalData.evaluated_count ?? 0;
              return {
                month,
                evaluated,
                total,
                rate: total > 0 ? Math.round((evaluated / total) * 100) : 0,
                isClosed: Boolean(evalData.is_closed),
              };
            } catch {
              return null;
            }
          }),
        );
        setMonthlyRates(monthChecks.filter((entry): entry is MonthlyRate => entry !== null));
      } else {
        setMonthlyRates([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "대시보드 데이터를 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }, [year, canViewMonthlyEvaluations]);

  useEffect(() => {
    queueMicrotask(() => {
      void loadDashboard();
    });
  }, [loadDashboard]);

  const scopeLabel =
    user?.grade && user?.class_no ? `${user.grade}학년 ${user.class_no}반` : `${year}학년도`;

  const stats: Stat[] = [
    {
      title: "미심사 증빙",
      icon: "pending_actions",
      iconClass: "bg-warning-container text-warning",
      value: String(metrics?.pending_submissions_count ?? 0),
    },
    {
      title: "이의신청",
      icon: "gavel",
      iconClass: "bg-appeal-container text-appeal",
      value: String(metrics?.appeals_count ?? 0),
    },
    {
      title: "봉사 신청·실적 대기",
      icon: "volunteer_activism",
      iconClass: "bg-info-container text-info",
      value: String(
        (metrics?.pending_volunteer_plans_count ?? 0) +
          (metrics?.pending_volunteer_records_count ?? 0),
      ),
    },
    {
      title: "벌점 경고 학생",
      scope: scopeLabel,
      icon: "warning",
      iconClass: "bg-error-container text-error",
      value: String(metrics?.threshold_alert_students_count ?? 0),
      unit: "명",
    },
  ];

  const isAdmin = user?.role === "admin";
  const achievementRate = metrics?.class_achievement_rate ?? 0;
  const latestFive = recentSubmissions.slice(0, 5);
  const resubmitOrAppealItems = recentSubmissions
    .filter((item) => item.status_code === 5 || item.status_code === 6)
    .slice(0, 5);
  const awaitingScoreItems = recentSubmissions
    .filter(
      (item) =>
        item.status_code === 1 ||
        item.status_code === 2 ||
        (item.granted_score == null && item.status_code !== 4),
    )
    .slice(0, 5);

  return (
    <>
      <div className="flex flex-col gap-gutter-sm">
        <Breadcrumb items={["교사", "대시보드"]} />
        <div className="flex flex-wrap items-end lg:items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-md">
            <PageTitle mobileTitle="교사 대시보드" mobileCaption={formatTeacherCaption(user)}>
              대시보드
            </PageTitle>
            <Badge tone="info" className="tabular-nums">
              {metrics?.academic_year ?? year}학년도
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-xs">
            <Button
              variant="secondary"
              size="compact"
              onClick={() => open("committee-confirm", { data: { onSaved: loadDashboard } })}
              className="gap-gutter-xs"
            >
              <Icon name="gavel" className="text-[18px] text-primary" />
              일괄 확정·심의
            </Button>
            {isAdmin ? (
              <>
                <Button
                  variant="secondary"
                  size="compact"
                  onClick={() =>
                    open("monthly-close" as never, {
                      data: { year, onClosed: loadDashboard },
                    })
                  }
                  className="gap-gutter-xs"
                >
                  <Icon name="lock" className="text-[18px] text-primary" />
                  월별 마감
                </Button>
                <Button
                  variant="secondary"
                  size="compact"
                  onClick={() =>
                    open("award-register" as never, {
                      data: { onSaved: loadDashboard },
                    })
                  }
                  className="gap-gutter-xs"
                >
                  <Icon name="workspace_premium" className="text-[18px] text-primary" />
                  공식 수여
                </Button>
              </>
            ) : null}
            <Link
              href="/teacher/evidence"
              className={buttonClass({
                variant: "text",
                size: "compact",
                className: "gap-gutter-xs",
              })}
            >
              증빙 심사로
              <Icon name="arrow_forward" className="text-[18px]" />
            </Link>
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
        aria-label="교사 핵심 지표"
        className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm lg:gap-gutter-md items-stretch"
      >
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </section>

      <section
        aria-label="학급 인증 달성률"
        className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md"
      >
        <Card className="lg:col-span-6 flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-lg text-on-surface">학급 인증 달성률</h2>
            <span className="font-label text-label-md text-on-surface-variant">{scopeLabel}</span>
          </div>
          <div className="flex items-baseline justify-between tabular-nums">
            <span className="font-headline text-headline-lg text-primary">
              {loading ? "—" : `${achievementRate.toFixed(1)}%`}
            </span>
            <Link href="/teacher/students" className="font-label text-label-md text-primary hover:underline">
              담당 학생 목록 보기
            </Link>
          </div>
          <ProgressBar value={achievementRate} max={100} size="lg" label="학급 인증 달성률" />
        </Card>

        <Card className="lg:col-span-6 flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-lg text-on-surface">3학년 · 1학기 월별 평가 현황</h2>
            {isAdmin ? (
              <button
                type="button"
                onClick={() =>
                  open("monthly-close" as never, {
                    data: { year, onClosed: loadDashboard },
                  })
                }
                className="font-label text-label-md text-primary hover:underline"
              >
                마감 관리
              </button>
            ) : null}
          </div>
          {!canViewMonthlyEvaluations ? (
            <p className="font-body text-body-sm text-on-surface-variant">
              3학년 1학기(3~7월) 월별 평가 현황은 3학년 담당 교사에게 표시됩니다.
            </p>
          ) : monthlyRates.length === 0 ? (
            <p className="font-body text-body-sm text-on-surface-variant">
              표시할 월별 평가 데이터가 없습니다.
            </p>
          ) : (
            <div className="flex flex-col gap-gutter-sm">
              {monthlyRates.map((item) => (
                <div key={item.month} className="flex items-center gap-gutter-sm">
                  <span className="font-label text-label-md text-on-surface-variant w-10 shrink-0 tabular-nums">
                    {item.month}월
                  </span>
                  <ProgressBar
                    value={item.rate}
                    size="md"
                    barClassName={item.isClosed ? "bg-error" : "bg-primary"}
                  />
                  <span className="font-label text-label-md text-on-surface w-12 text-right tabular-nums shrink-0">
                    {item.rate}%
                  </span>
                  {item.isClosed ? (
                    <Badge tone="error" size="sm" className="shrink-0">
                      마감
                    </Badge>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </Card>
      </section>

      <section
        aria-label="제출 자료 현황 요약"
        className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-md items-stretch"
      >
        <SubmissionSummaryCard
          title="최근 제출 자료"
          icon="schedule"
          emptyText="최근 제출된 자료가 없습니다."
          items={latestFive}
          href="/teacher/evidence"
        />
        <SubmissionSummaryCard
          title="재제출 · 이의신청 자료"
          icon="gavel"
          emptyText="재제출 또는 이의신청 자료가 없습니다."
          items={resubmitOrAppealItems}
          href="/teacher/evidence"
        />
        <SubmissionSummaryCard
          title="점수 미부여(심사 대기) 자료"
          icon="pending_actions"
          emptyText="심사 대기 중인 자료가 없습니다."
          items={awaitingScoreItems}
          href="/teacher/evidence"
        />
      </section>
    </>
  );
}

function SubmissionSummaryCard({
  title,
  icon,
  emptyText,
  items,
  href,
}: {
  title: string;
  icon: string;
  emptyText: string;
  items: SubmissionListRow[];
  href: string;
}) {
  return (
    <Card className="flex flex-col gap-gutter-sm">
      <div className="flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-xs min-w-0">
          <Icon name={icon} className="text-[18px] text-primary shrink-0" />
          <h2 className="font-title text-title-md text-on-surface truncate">{title}</h2>
        </div>
        <Link href={href} className="font-label text-label-sm text-primary hover:underline shrink-0">
          전체 보기
        </Link>
      </div>
      {items.length === 0 ? (
        <p className="font-body text-body-sm text-on-surface-variant py-gutter-sm">{emptyText}</p>
      ) : (
        <ul className="divide-y divide-outline-variant/30">
          {items.map((item) => (
            <li key={item.submission_id} className="py-gutter-xs">
              <Link
                href={href}
                className="flex items-center justify-between gap-gutter-sm rounded-sm hover:bg-surface-container-low/70 px-1 py-1 transition-colors"
              >
                <div className="flex flex-col min-w-0">
                  <span className="font-title text-label-lg text-on-surface truncate">
                    {item.student_name} · {item.item_name ?? item.detail ?? `#${item.submission_id}`}
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant tabular-nums truncate">
                    {item.area_name} · {formatKstDate(item.created_at)}
                  </span>
                </div>
                <Badge
                  tone={submissionStatusTone(item.status_code, item.status)}
                  size="sm"
                  className="shrink-0"
                >
                  {item.status}
                </Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

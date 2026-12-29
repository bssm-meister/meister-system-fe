"use client";

import Link from "next/link";
import { useState } from "react";
import { formatKstDate, submissionStatusText, submissionStatusTone } from "@/lib/certification";
import { ErrorNotice } from "@/components/ui/error-notice";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";
import { useDialog } from "@/components/dialogs/dialog-provider";
import type { EvidenceReviewData } from "@/components/dialogs/evidence-review-dialog";
import { PageTitle } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { StatCard, type Stat } from "@/components/ui/stat-card";
import { teacherApi, useAcademicYear, useAuth } from "@/lib/api";
import { useDataChanged } from "@/lib/data-events";
import { loadReviewQueue, submissionTitle, type SubmissionItem } from "./evidence/submissions";
import { DoneNotice } from "./form-parts";

/** 목록마다 보이는 건수. 나머지는 증빙 심사 화면에서 본다. */
const LIST_LIMIT = 5;

/** 3학년 1학기에 매달 평가하는 달 */
const EVALUATION_MONTHS = [3, 4, 5, 6, 7];

export function TeacherDashboardClient() {
  const { user } = useAuth();
  const { year } = useAcademicYear();
  const { open } = useDialog();
  const [notice, setNotice] = useState<string | null>(null);

  const metrics = useKeyedLoad(`dashboard:${year}`, () => teacherApi.dashboard({ year }));
  const queue = useKeyedLoad(`review-queue:${year}`, () => loadReviewQueue(year));
  useDataChanged("submissions", () => {
    metrics.reload();
    queue.reload();
  });
  useDataChanged("volunteer", metrics.reload);
  useDataChanged("points", metrics.reload);

  const className =
    user?.grade && user.class_no ? `${user.grade}학년 ${user.class_no}반` : undefined;
  const plans = metrics.data?.pending_volunteer_plans_count;
  const records = metrics.data?.pending_volunteer_records_count;
  const rate = metrics.data?.class_achievement_rate;
  const count = (value: number | undefined) => (value === undefined ? "—" : String(value));

  const stats: Array<Stat & { href: string }> = [
    {
      title: "심사 대기",
      icon: "pending_actions",
      iconClass: "bg-warning-container text-warning",
      value: count(queue.data?.pending.length),
      unit: "건",
      href: "/teacher/evidence",
    },
    {
      title: "이의신청",
      icon: "gavel",
      iconClass: "bg-appeal-container text-appeal",
      value: count(queue.data?.appeals.length),
      unit: "건",
      href: "/teacher/evidence?tab=appeal",
    },
    {
      title: "봉사 신청",
      icon: "volunteer_activism",
      iconClass: "bg-info-container text-info",
      value: count(plans === undefined || records === undefined ? undefined : plans + records),
      unit: "건",
      href: "/teacher/volunteer",
    },
    {
      title: "순벌점 경고 학생",
      scope: className,
      icon: "warning",
      iconClass: "bg-error-container text-error",
      value: count(metrics.data?.threshold_alert_students_count),
      unit: "명",
      href: "/teacher/points",
    },
  ];

  function openReview(submission: SubmissionItem) {
    const data: EvidenceReviewData = { submission, onDone: setNotice };
    open("evidence-review", { data });
  }

  return (
    <>
      <PageTitle>대시보드</PageTitle>
      {notice ? <DoneNotice message={notice} onClose={() => setNotice(null)} /> : null}
      {metrics.error ? <ErrorNotice onRetry={metrics.reload}>{metrics.error}</ErrorNotice> : null}
      {queue.error ? (
        <ErrorNotice onRetry={queue.reload}>{`심사할 증빙을 불러오지 못했습니다. ${queue.error}`}</ErrorNotice>
      ) : null}
      {queue.data?.truncated ? (
        <p role="note" className="font-body text-body-sm text-on-surface-variant">
          증빙이 너무 많아 일부만 불러왔습니다. 화면의 개수는 실제보다 적을 수 있습니다.
        </p>
      ) : null}

      <section
        aria-label="처리할 일"
        className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm lg:gap-gutter-md items-stretch"
      >
        {stats.map(({ href, ...stat }) => (
          <Link
            key={stat.title}
            href={href}
            className="rounded-md lg:rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 outline-primary"
          >
            <StatCard {...stat} />
          </Link>
        ))}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md items-start">
        <QueueCard
          title="심사 대기"
          href="/teacher/evidence"
          emptyText="심사를 기다리는 증빙이 없습니다."
          items={queue.data?.pending ?? null}
          isLoading={queue.isLoading}
          onSelect={openReview}
        />
        <QueueCard
          title="이의신청"
          href="/teacher/evidence?tab=appeal"
          emptyText="심사할 이의신청이 없습니다."
          items={queue.data?.appeals ?? null}
          isLoading={queue.isLoading}
          onSelect={openReview}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md items-start">
        <Card className="gap-gutter-md">
          <CardHeader title={className ? `${className} 인증 달성률` : "학급 인증 달성률"}>
            <Link
              href="/teacher/students"
              className="min-h-10 inline-flex items-center font-label text-label-md text-primary hover:underline"
            >
              담당 학생 보기
            </Link>
          </CardHeader>
          <span className="font-headline text-headline-lg text-primary tabular-nums">
            {rate === undefined ? "—" : `${rate.toFixed(1)}%`}
          </span>
          {rate === undefined ? null : <ProgressBar value={rate} size="lg" />}
        </Card>
        {user?.grade === 3 ? <MonthlyCard year={year} /> : null}
      </div>
    </>
  );
}

type QueueCardProps = {
  title: string;
  /** 이 목록이 있는 증빙 심사 탭 */
  href: string;
  emptyText: string;
  /** 아직 받지 못했으면 null */
  items: SubmissionItem[] | null;
  isLoading: boolean;
  onSelect: (submission: SubmissionItem) => void;
};

/** 오래 기다린 것부터 몇 건만 보인다. 누르면 바로 심사한다. */
function QueueCard({ title, href, emptyText, items, isLoading, onSelect }: QueueCardProps) {
  return (
    <Card aria-label={title} className="gap-gutter-sm">
      <CardHeader title={title}>
        <Link
          href={href}
          className="min-h-10 inline-flex items-center font-label text-label-md text-primary hover:underline tabular-nums"
        >
          {items && items.length > LIST_LIMIT ? `${items.length}건 모두 보기` : "증빙 심사로"}
        </Link>
      </CardHeader>
      {!items ? (
        <p className="font-body text-body-md text-on-surface-variant">
          {isLoading ? "불러오는 중..." : "목록을 불러오지 못했습니다."}
        </p>
      ) : items.length === 0 ? (
        <p className="font-body text-body-md text-on-surface-variant">{emptyText}</p>
      ) : (
        <ul className="divide-y divide-outline-variant/30">
          {items.slice(0, LIST_LIMIT).map((item) => (
            <li key={item.submission_id}>
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => onSelect(item)}
                className="w-full text-left flex items-center justify-between gap-gutter-sm rounded-sm px-gutter-xs py-gutter-sm hover:bg-surface-container-low/70 transition-colors duration-state-change focus-visible:outline-2 outline-primary"
              >
                <span className="flex flex-col min-w-0">
                  <span className="font-title text-title-md text-on-surface truncate">
                    {item.student_name} · {submissionTitle(item)}
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant tabular-nums truncate">
                    {item.area_name} · {formatKstDate(item.created_at)} 제출
                  </span>
                </span>
                <Badge tone={submissionStatusTone(item.status_code, item.status)} size="sm">
                  {submissionStatusText(item.status_code, item.status)}
                </Badge>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function MonthlyCard({ year }: { year: number }) {
  const { data, error, isLoading, reload } = useKeyedLoad(`monthly:${year}`, async () => ({
    months: await Promise.all(
      EVALUATION_MONTHS.map(async (month) => ({
        month,
        ...(await teacherApi.monthlyEvaluations({ year, month })),
      })),
    ),
  }));

  return (
    <Card aria-label="월별 평가" className="gap-gutter-md">
      <CardHeader title="3학년 1학기 월별 평가" />
      {error ? <ErrorNotice onRetry={reload}>{error}</ErrorNotice> : null}
      {isLoading ? (
        <p role="status" className="font-body text-body-md text-on-surface-variant">
          불러오는 중...
        </p>
      ) : null}
      {data ? (
        <ul className="flex flex-col gap-gutter-sm">
          {data.months.map((item) => {
            const total = item.total_students ?? 0;
            const evaluated = item.evaluated_count ?? 0;
            return (
              <li key={item.month} className="flex items-center gap-gutter-sm">
                <span className="font-label text-label-md text-on-surface-variant w-8 shrink-0 tabular-nums">
                  {item.month}월
                </span>
                <ProgressBar
                  value={evaluated}
                  max={total}
                  size="md"
                  barClassName={item.is_closed ? "bg-outline" : "bg-primary"}
                />
                <span className="font-label text-label-md text-on-surface text-right tabular-nums whitespace-nowrap shrink-0">
                  {total > 0 ? `${evaluated} / ${total}명` : "대상 없음"}
                </span>
                {item.is_closed ? (
                  <Badge tone="neutral" size="sm">
                    마감
                  </Badge>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </Card>
  );
}

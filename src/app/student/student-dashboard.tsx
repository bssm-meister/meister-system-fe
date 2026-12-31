"use client";

import Link from "next/link";
import { PageMain, PageTitle } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ProgressBar } from "@/components/ui/progress-bar";
import { studentApi, useAcademicYear, useAuth, volunteerApi } from "@/lib/api";
import type { AnnualAreaScore, AnnualCertificationStatus } from "@/lib/api/endpoints/student";
import { cn } from "@/lib/cn";
import { useDataChanged } from "@/lib/data-events";
import {
  areaBarClass,
  certStatusText,
  certStatusTone,
  formatHours,
  formatKstDate,
  formatScore,
  submissionStatusText,
  submissionStatusTone,
} from "@/lib/certification";
import { evidenceCategory, evidenceTitle } from "./evidence/evidences";
import { useEvidenceActions } from "./evidence/use-evidence-actions";
import { useSubmissions } from "./evidence/use-submissions";
import { ErrorNotice } from "@/components/ui/error-notice";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";

const RECENT_COUNT = 5;

export function StudentDashboard() {
  const { user } = useAuth();
  const { year } = useAcademicYear();
  const studentId = user?.student_id ?? null;

  const status = useKeyedLoad(`${studentId}:${year}`, async () => {
    if (studentId === null) throw new Error("학생 번호가 없는 계정입니다.");
    return studentApi.certificationStatus(studentId, { year });
  });
  useDataChanged("submissions", status.reload);
  useDataChanged("points", status.reload);
  const submissions = useSubmissions(studentId, year);
  const revisionCount =
    submissions.data?.items.filter((row) => row.status_code === 5).length ?? 0;

  if (status.isLoading) return <DashboardSkeleton />;

  return (
    <PageMain>
      <div className="flex items-end justify-between gap-gutter-md">
        <div className="min-w-0">
          {user ? (
            <p className="font-body text-body-sm text-on-surface-variant lg:hidden">
              {user.grade && user.class_no ? `${user.grade}학년 ${user.class_no}반 · ` : ""}
              {user.name}
            </p>
          ) : null}
          <PageTitle>내 현황</PageTitle>
        </div>
        <Button
          size="compact"
          dialog="evidence-submit"
          className="gap-gutter-xs shrink-0 lg:hidden"
        >
          <Icon name="upload_file" className="text-[18px]" />
          증빙 제출
        </Button>
      </div>
      {revisionCount > 0 ? <RevisionNotice count={revisionCount} /> : null}
      {status.error ? <ErrorNotice onRetry={status.reload}>{status.error}</ErrorNotice> : null}
      <section
        aria-label="인증 요약"
        className="grid grid-cols-2 lg:grid-cols-3 gap-gutter-sm lg:gap-gutter-md"
      >
        {status.data ? <ScoreCard status={status.data} studentId={studentId} /> : null}
        <VolunteerCard />
        {status.data ? <PointsCard status={status.data} /> : null}
      </section>
      {status.data ? <AreaScores areas={status.data.areas} /> : null}
      <RecentEvidences list={submissions} year={year} />
    </PageMain>
  );
}

function RevisionNotice({ count }: { count: number }) {
  return (
    <Link
      href="/student/evidence?tab=revision"
      className="rounded-lg bg-warning-container/70 text-on-warning-container p-gutter-md flex items-center gap-gutter-sm focus-visible:outline-2 outline-primary"
    >
      <Icon name="error" className="text-[20px] shrink-0" />
      <span className="flex-1 min-w-0 flex flex-col">
        <span className="font-title text-title-md">보완 요청 {count}건</span>
        <span className="font-body text-body-sm text-pretty">
          증빙 내역에서 선생님 의견을 확인하고 다시 제출해 주세요
        </span>
      </span>
      <Icon name="chevron_right" className="text-[20px] shrink-0" />
    </Link>
  );
}

function SummaryCard({
  title,
  badge,
  href,
  className,
  children,
}: {
  title: string;
  badge?: React.ReactNode;
  /** 카드를 눌렀을 때 갈 화면 */
  href?: string;
  className?: string;
  children: React.ReactNode;
}) {
  // 링크 안에서는 article이 링크의 이름을 가려 div로 둔다.
  const Box = href ? "div" : "article";
  const card = (
    <Box
      className={cn(
        "h-full min-w-0 bg-surface-container-lowest rounded-lg p-gutter-md flex flex-col gap-gutter-sm",
        className,
      )}
    >
      <header className="flex flex-wrap items-center justify-between gap-gutter-xs">
        <h2 className="font-title text-title-md text-on-surface">{title}</h2>
        {badge}
      </header>
      {children}
    </Box>
  );

  if (!href) return card;
  return (
    <Link
      href={href}
      className="min-w-0 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 outline-primary"
    >
      {card}
    </Link>
  );
}

function SummaryValue({ value, max }: { value: string; max?: string }) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-gutter-xs tabular-nums">
      <span className="font-headline text-headline-md lg:text-headline-lg text-on-surface">
        {value}
      </span>
      {max ? (
        <span className="font-body text-body-sm lg:text-body-md text-on-surface-variant">
          / {max}
        </span>
      ) : null}
    </p>
  );
}

function ScoreCard({
  status,
  studentId,
}: {
  status: AnnualCertificationStatus;
  studentId: number | null;
}) {
  const { total_score: score, max_possible_score: max, pending_count: pending } = status;
  // 누적 점수는 참고로 덧붙이는 값이라 받지 못하면 적지 않는다.
  const cumulative = useKeyedLoad(`${studentId}`, async () => {
    if (studentId === null) throw new Error("학생 번호가 없는 계정입니다.");
    return studentApi.cumulativeCertification(studentId);
  }).data?.cumulative_score;
  const notes = [
    max > 0 ? `${((score / max) * 100).toFixed(1)}% 달성` : null,
    pending > 0 ? `심사 대기 ${pending}건` : null,
    typeof cumulative === "number" ? `입학 후 누적 ${formatScore(cumulative)}` : null,
  ].filter(Boolean);

  return (
    <SummaryCard
      title="총 인증 점수"
      badge={<Badge tone={certStatusTone(status.cert_status)}>{certStatusText(status.cert_status)}</Badge>}
      className="max-lg:col-span-2"
    >
      <SummaryValue value={formatScore(score)} max={formatScore(max)} />
      <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
        {notes.join(" · ")}
      </p>
      {certStatusText(status.cert_status) === "판정 전" ? (
        <p className="font-body text-body-sm text-on-surface-variant">
          아직 심사하지 않은 증빙이 있어 달성 여부가 정해지지 않았습니다.
        </p>
      ) : null}
    </SummaryCard>
  );
}

function VolunteerCard() {
  const { data, error, reload } = useKeyedLoad("me", () => volunteerApi.myStats());
  useDataChanged("volunteer", reload);
  if (!data) {
    return (
      <SummaryCard title="누적 봉사시간">
        {error ? (
          <ErrorNotice onRetry={reload}>{error}</ErrorNotice>
        ) : (
          <p role="status" className="font-body text-body-sm text-on-surface-variant">
            불러오는 중입니다...
          </p>
        )}
      </SummaryCard>
    );
  }

  const { cumulative_hours: hours, goal_hours: goal } = data;
  const hasGoal = goal > 0;
  return (
    <SummaryCard title="누적 봉사시간" href="/student/volunteer">
      <SummaryValue
        value={formatHours(hours)}
        max={hasGoal ? formatHours(goal) : undefined}
      />
      {hasGoal ? (
        <>
          <ProgressBar value={hours} max={goal} size="md" />
          <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
            {hours >= goal ? "졸업 기준을 채웠습니다" : `${formatHours(goal - hours)} 남음`}
          </p>
        </>
      ) : null}
    </SummaryCard>
  );
}

function PointsCard({ status }: { status: AnnualCertificationStatus }) {
  const { merit_total: merit, demerit_total: demerit, net_point_total: net } = status;
  return (
    <SummaryCard title="상벌점" href="/student/points">
      <SummaryValue
        value={net < 0 ? `−${formatScore(Math.abs(net))}` : `${net > 0 ? "+" : ""}${formatScore(net)}`}
      />
      <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
        상점 {formatScore(merit)} · 벌점 {formatScore(Math.abs(demerit))}
      </p>
    </SummaryCard>
  );
}

const gradeTones = { S: "success", A: "info", B: "warning" } as const;

function AreaScores({ areas }: { areas: AnnualAreaScore[] }) {
  return (
    <section aria-labelledby="area-scores" className="flex flex-col gap-gutter-sm">
      <div className="flex flex-wrap items-center justify-between gap-x-gutter-sm">
        <h2
          id="area-scores"
          className="font-title text-title-lg lg:font-headline lg:text-headline-md text-on-surface"
        >
          영역별 인증 점수
        </h2>
        <div className="flex max-lg:-mx-gutter-sm">
          <Link
            href="/student/criteria"
            className={buttonClass({
              variant: "text",
              size: "compact",
              className: "gap-gutter-xs shrink-0 max-lg:px-gutter-sm",
            })}
          >
            <Icon name="menu_book" className="text-[18px] max-lg:hidden" />
            인증 기준
          </Link>
          <Button
            variant="text"
            size="compact"
            dialog="certificate-print"
            className="gap-gutter-xs shrink-0 max-lg:px-gutter-sm"
          >
            <Icon name="print" className="text-[18px] max-lg:hidden" />
            인증서 인쇄
          </Button>
        </div>
      </div>
      {areas.length === 0 ? (
        <p className="bg-surface-container-lowest rounded-lg p-gutter-md font-body text-body-md text-on-surface-variant">
          이 학년도에 등록된 인증 영역이 없습니다.
        </p>
      ) : (
        <ul className="max-lg:bg-surface-container-lowest max-lg:rounded-lg max-lg:divide-y divide-outline-variant/30 lg:grid lg:grid-cols-5 lg:gap-gutter-sm">
          {areas.map((area, index) => (
            <AreaScore key={area.area_id} area={area} barClassName={areaBarClass(index)} />
          ))}
        </ul>
      )}
    </section>
  );
}

function AreaScore({ area, barClassName }: { area: AnnualAreaScore; barClassName: string }) {
  const tone = gradeTones[area.grade as keyof typeof gradeTones];
  const note = [
    tone && area.status !== "달성" ? area.status : null,
    area.pending_count > 0 ? `심사 대기 ${area.pending_count}건` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <li className="p-gutter-md flex flex-col gap-gutter-xs lg:gap-gutter-sm lg:bg-surface-container-lowest lg:rounded-lg">
      <div className="flex lg:flex-col max-lg:items-center max-lg:justify-between gap-gutter-xs">
        <span className="font-title text-title-md text-on-surface break-keep">{area.name}</span>
        <Badge tone={tone ?? "error"} size="sm" className="self-start max-lg:self-center">
          {tone ? `${area.grade}등급` : "미달성"}
        </Badge>
      </div>
      <div className="lg:mt-auto flex flex-wrap items-baseline justify-between gap-x-gutter-sm font-body text-body-sm text-on-surface-variant tabular-nums">
        <span>
          <span className="font-title text-title-md lg:text-title-lg text-on-surface">
            {formatScore(area.score)}
          </span>{" "}
          / {formatScore(area.max_score)}
        </span>
        {note ? <span>{note}</span> : null}
      </div>
      <ProgressBar value={area.score} max={area.max_score} barClassName={barClassName} />
    </li>
  );
}

function RecentEvidences({
  list,
  year,
}: {
  list: ReturnType<typeof useSubmissions>;
  year: number;
}) {
  const { showDetail } = useEvidenceActions();
  const { data, error, isLoading, reload } = list;

  return (
    <section aria-labelledby="recent-evidences" className="flex flex-col gap-gutter-sm">
      <div className="flex items-center justify-between gap-gutter-sm">
        <h2
          id="recent-evidences"
          className="font-title text-title-lg lg:font-headline lg:text-headline-md text-on-surface"
        >
          최근 제출한 증빙
        </h2>
        {data && data.items.length > 0 ? (
          <Link
            href="/student/evidence"
            className="inline-flex items-center min-h-10 px-gutter-xs font-label text-label-lg text-primary hover:underline tabular-nums rounded-xs focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
          >
            {data.truncated ? "전체 보기" : `전체 ${data.items.length}건 보기`}
          </Link>
        ) : null}
      </div>
      {error ? <ErrorNotice onRetry={reload}>{error}</ErrorNotice> : null}
      {isLoading ? <ListMessage>증빙을 불러오는 중입니다...</ListMessage> : null}
      {data?.items.length === 0 ? (
        <ListMessage>
          {year}학년도에 제출한 증빙이 없습니다. ‘증빙 제출’에서 첫 증빙을 올려 보세요.
        </ListMessage>
      ) : null}
      {data && data.items.length > 0 ? (
        <ul className="bg-surface-container-lowest rounded-lg overflow-hidden divide-y divide-outline-variant/30">
          {data.items.slice(0, RECENT_COUNT).map((evidence) => (
            <li key={evidence.submission_id}>
              <button
                type="button"
                onClick={() => showDetail(evidence)}
                className="w-full text-left px-gutter-md py-gutter-sm flex items-center gap-gutter-sm lg:gap-gutter-md hover:bg-surface-container-low/50 focus-visible:outline-2 focus-visible:-outline-offset-2 outline-primary"
              >
                <span className="flex-1 min-w-0 flex flex-col">
                  <span className="font-title text-title-md text-on-surface truncate">
                    {evidenceTitle(evidence)}
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant tabular-nums truncate">
                    {formatKstDate(evidence.created_at).slice(5)} · {evidenceCategory(evidence)}
                  </span>
                </span>
                {evidence.score !== null ? (
                  <span className="font-title text-title-md text-on-surface tabular-nums whitespace-nowrap">
                    {formatScore(evidence.score)}
                  </span>
                ) : null}
                <Badge tone={submissionStatusTone(evidence.status_code, evidence.status)} size="sm">
                  {submissionStatusText(evidence.status_code, evidence.status)}
                </Badge>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function ListMessage({ children }: { children: React.ReactNode }) {
  return (
    <p className="bg-surface-container-lowest rounded-lg px-gutter-md py-gutter-lg text-center font-body text-body-md text-on-surface-variant">
      {children}
    </p>
  );
}

export function DashboardSkeleton() {
  return (
    <div role="status" className="w-full p-gutter-lg flex flex-col gap-gutter-md">
      <span className="sr-only">인증 현황을 불러오는 중입니다.</span>
      <div className="h-10 w-40 rounded-md bg-surface-container-high" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-md">
        <div className="h-36 rounded-lg bg-surface-container-lowest" />
        <div className="h-36 rounded-lg bg-surface-container-lowest" />
        <div className="h-36 rounded-lg bg-surface-container-lowest" />
      </div>
    </div>
  );
}

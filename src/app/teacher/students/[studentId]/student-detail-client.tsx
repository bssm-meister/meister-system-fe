"use client";

import Link from "next/link";
import {
  certStatusTone,
  formatHours,
  formatKstDate,
  formatScore,
  submissionStatusTone,
} from "@/lib/certification";
import { ErrorNotice } from "@/components/ui/error-notice";
import { useKeyedLoad, type KeyedLoad } from "@/lib/hooks/use-keyed-load";
import type { CertificateData } from "@/components/dialogs/certificate-print-dialog";
import { useDialog } from "@/components/dialogs/dialog-provider";
import type { PointsGrantData } from "@/components/dialogs/points-grant-dialog";
import type { RecordRegisterData } from "@/components/dialogs/record-register-dialog";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { StatCard, type Stat } from "@/components/ui/stat-card";
import {
  fetchAllPages,
  type PagedItems,
  pointsApi,
  studentApi,
  teacherApi,
  useAcademicYear,
  volunteerApi,
} from "@/lib/api";
import { cn } from "@/lib/cn";
import { useDataChanged } from "@/lib/data-events";
import { formatPoints, pointLabel, pointTextClass } from "@/lib/points";
import { formatStudentCode } from "../students";

export function StudentDetailClient({ studentId }: { studentId: number }) {
  if (!Number.isInteger(studentId) || studentId < 1) {
    return (
      <div role="alert" className="flex flex-col items-start gap-gutter-md">
        <p className="font-body text-body-md text-on-surface">
          주소가 잘못되어 학생을 찾을 수 없습니다.
        </p>
        <BackToRoster />
      </div>
    );
  }
  return <StudentDetail studentId={studentId} />;
}

function BackToRoster() {
  return (
    <Link href="/teacher/students" className={buttonClass({ variant: "secondary", size: "compact" })}>
      담당 학생 목록으로
    </Link>
  );
}

function StudentDetail({ studentId }: { studentId: number }) {
  const { year } = useAcademicYear();
  const { open } = useDialog();
  const key = `${studentId}:${year}`;
  const { data: detail, error, isLoading, reload } = useKeyedLoad(key, () =>
    teacherApi.studentDetail(studentId, { year }),
  );
  const submissions = useKeyedLoad(key, () =>
    fetchAllPages(
      async (page, size) =>
        (await studentApi.submissions(studentId, { year, page, size })).data,
      { key: (row) => row.submission_id },
    ),
  );
  const points = useKeyedLoad(key, () =>
    fetchAllPages(
      async (page, size) =>
        (await pointsApi.list({ year, student_id: studentId, page, size })).data,
      { key: (record) => record.point_id },
    ),
  );
  const criteria = useKeyedLoad(String(year), () => volunteerApi.getCriteria({ year }));

  useDataChanged("submissions", () => {
    reload();
    submissions.reload();
  });
  useDataChanged("points", () => {
    reload();
    points.reload();
  });
  useDataChanged("volunteer", reload);

  if (!detail) {
    return isLoading || !error ? (
      <p role="status" className="font-body text-body-md text-on-surface-variant">
        학생 정보를 불러오는 중...
      </p>
    ) : (
      <div className="flex flex-col items-start gap-gutter-md *:first:w-full">
        <ErrorNotice onRetry={reload}>{error}</ErrorNotice>
        <BackToRoster />
      </div>
    );
  }

  const code = formatStudentCode(detail.grade, detail.class_num, detail.number);
  const students = [{ student_id: detail.student_id, name: detail.name, code }];
  const hours = detail.volunteer_hours?.cumulative_hours;
  const goal = criteria.data?.graduation_goal_hours;
  const demerit = detail.net_demerit_points;
  const areas = detail.area_scores ?? [];

  const stats: Stat[] = [
    {
      title: "총점",
      icon: "analytics",
      iconClass: "bg-primary-soft text-primary",
      value: formatScore(detail.total_score),
      unit: detail.target_score ? `/ ${formatScore(detail.target_score)}` : undefined,
    },
    {
      title: "달성률",
      icon: "workspace_premium",
      iconClass: "bg-success-container text-success",
      value:
        typeof detail.achievement_rate === "number"
          ? `${detail.achievement_rate.toFixed(1)}%`
          : "—",
    },
    {
      title: "봉사시간",
      icon: "volunteer_activism",
      iconClass: "bg-serenity-soft text-on-serenity-soft",
      value: formatHours(hours),
      unit: goal ? `/ ${goal}시간` : undefined,
    },
    {
      title: "순벌점",
      icon: "shield",
      iconClass: "bg-surface-container text-on-surface-variant",
      value: formatScore(demerit),
      valueClass: typeof demerit === "number" && demerit >= 10 ? "text-error" : undefined,
    },
  ];

  const certificate: CertificateData = { studentId: detail.student_id };
  const pointsGrant: PointsGrantData = { students };
  const recordRegister: RecordRegisterData = { students };

  return (
    <>
      {error ? <ErrorNotice onRetry={reload}>{error}</ErrorNotice> : null}
      <div className="flex flex-col gap-gutter-sm">
        <Breadcrumb items={["담당 학생", detail.name]} />
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-display-md-mobile lg:text-headline-lg text-on-surface tabular-nums">
              {detail.name} {code}
            </h1>
            <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
              {year}학년도 {detail.grade}학년 {detail.class_num}반 {detail.number}번
            </p>
          </div>
          <div className="grid grid-cols-3 gap-gutter-sm max-lg:w-full max-lg:*:px-gutter-xs">
            <Button
              variant="secondary"
              size="compact"
              label="md"
              onClick={() => open("certificate-print", { data: certificate })}
            >
              인증서 인쇄
            </Button>
            <Button
              variant="secondary"
              size="compact"
              label="md"
              onClick={() => open("points-grant", { data: pointsGrant })}
            >
              상벌점 부여
            </Button>
            <Button
              size="compact"
              label="md"
              onClick={() => open("record-register", { data: recordRegister })}
            >
              실적 등록
            </Button>
          </div>
        </div>
      </div>

      <section
        aria-label="요약"
        className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm lg:gap-gutter-md items-stretch"
      >
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </section>

      <CumulativeCard studentId={studentId} goal={goal} />

      <Card aria-label="영역별 점수" className="gap-gutter-sm">
        <CardHeader title="영역별 점수" />
        {areas.length === 0 ? (
          <p className="font-body text-body-md text-on-surface-variant">
            이 학년도에 집계된 영역 점수가 없습니다.
          </p>
        ) : (
          <table className="w-full border-collapse text-left tabular-nums">
            <thead className="border-b border-outline-variant/40 font-label text-label-md text-on-surface-variant">
              <tr>
                <th scope="col" className="py-gutter-sm">
                  영역
                </th>
                <th scope="col" className="py-gutter-sm text-right whitespace-nowrap">
                  점수 / 만점
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {areas.map((area) => (
                <tr key={area.area_id}>
                  <td className="py-gutter-sm font-title text-title-md text-on-surface">
                    {area.area_name}
                  </td>
                  <td className="py-gutter-sm text-right whitespace-nowrap font-body text-body-md text-on-surface-variant">
                    <span className="font-title text-title-md text-on-surface">
                      {formatScore(area.score, "")}
                    </span>{" "}
                    / {formatScore(area.max_score)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <HistoryCard
        title="증빙"
        list={submissions}
        emptyText="이 학년도에 낸 증빙이 없습니다."
        keyOf={(row) => row.submission_id}
        render={(row) => (
          <>
            <div className="min-w-0 flex flex-col">
              <span className="font-title text-title-md text-on-surface">
                {row.detail || row.item_name || "제목 없는 증빙"}
              </span>
              <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                {row.area_name} · {formatKstDate(row.created_at)}
              </span>
            </div>
            <div className="flex items-center gap-gutter-sm shrink-0">
              {row.score !== null ? (
                <span className="font-title text-title-md text-on-surface tabular-nums">
                  {formatScore(row.score)}
                </span>
              ) : null}
              <Badge tone={submissionStatusTone(row.status_code, row.status)} size="sm">
                {row.status}
              </Badge>
            </div>
          </>
        )}
      />

      <HistoryCard
        title="상벌점"
        list={points}
        emptyText="이 학년도에 받은 상벌점이 없습니다."
        keyOf={(record) => record.point_id}
        render={(record) => (
          <>
            <div className="min-w-0 flex flex-col">
              <span className="font-title text-title-md text-on-surface">
                {record.rule_name ?? record.reason}
              </span>
              {record.rule_name && record.reason ? (
                <span className="font-body text-body-md text-on-surface-variant">
                  {record.reason}
                </span>
              ) : null}
              <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                {formatKstDate(record.occurred_at)}
                {record.assigned_by_name ? ` · ${record.assigned_by_name}` : ""}
              </span>
            </div>
            <span
              className={cn(
                "font-title text-title-md tabular-nums whitespace-nowrap shrink-0",
                pointTextClass[record.type],
              )}
            >
              {pointLabel[record.type]} {formatPoints(record.type, record.points)}
            </span>
          </>
        )}
      />
    </>
  );
}

/** 학년도와 상관없이 입학 후 쌓인 값. 서버가 주지 않은 값을 당해 값으로 채우지 않는다. */
function CumulativeCard({ studentId, goal }: { studentId: number; goal?: number }) {
  const { data, error, isLoading, reload } = useKeyedLoad(`cumulative:${studentId}`, () =>
    studentApi.cumulativeCertification(studentId),
  );
  useDataChanged("submissions", reload);
  useDataChanged("points", reload);
  useDataChanged("volunteer", reload);

  const status = data?.cert_status ?? data?.status;
  const hours = data?.volunteer_requirement?.completed_hours;
  return (
    <Card aria-label="3년 누적" className="gap-gutter-sm">
      <CardHeader title="3년 누적">
        {status ? <Badge tone={certStatusTone(status)}>{status}</Badge> : null}
      </CardHeader>
      {error ? <ErrorNotice onRetry={reload}>{error}</ErrorNotice> : null}
      {isLoading ? (
        <p role="status" className="font-body text-body-md text-on-surface-variant">
          불러오는 중...
        </p>
      ) : data ? (
        <dl className="grid grid-cols-2 gap-gutter-sm tabular-nums">
          <div>
            <dt className="font-label text-label-md text-on-surface-variant">누적 총점</dt>
            <dd className="font-title text-title-lg text-on-surface">
              {formatScore(data.cumulative_score ?? data.total_score)}
            </dd>
          </div>
          <div>
            <dt className="font-label text-label-md text-on-surface-variant">누적 봉사시간</dt>
            <dd className="font-title text-title-lg text-on-surface">
              {formatHours(hours)}
              {goal ? (
                <span className="font-body text-body-md text-on-surface-variant"> / {goal}시간</span>
              ) : null}
            </dd>
          </div>
        </dl>
      ) : null}
    </Card>
  );
}

type HistoryCardProps<T> = {
  title: string;
  list: KeyedLoad<PagedItems<T>>;
  emptyText: string;
  keyOf: (row: T) => number;
  render: (row: T) => React.ReactNode;
};

function HistoryCard<T>({ title, list, emptyText, keyOf, render }: HistoryCardProps<T>) {
  const { data, error, isLoading, reload } = list;
  return (
    <Card aria-label={title} className="gap-gutter-sm">
      <CardHeader title={title}>
        {data ? (
          <span className="font-label text-label-md text-on-surface-variant tabular-nums">
            {data.truncated ? `${data.total}건 중 ${data.items.length}건` : `${data.items.length}건`}
          </span>
        ) : null}
      </CardHeader>
      {error ? <ErrorNotice onRetry={reload}>{error}</ErrorNotice> : null}
      {isLoading ? (
        <p role="status" className="font-body text-body-md text-on-surface-variant">
          불러오는 중...
        </p>
      ) : data?.items.length === 0 ? (
        <p className="font-body text-body-md text-on-surface-variant">{emptyText}</p>
      ) : (
        <ul className="divide-y divide-outline-variant/30">
          {data?.items.map((row) => (
            <li
              key={keyOf(row)}
              className="py-gutter-sm flex items-center justify-between gap-gutter-md"
            >
              {render(row)}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

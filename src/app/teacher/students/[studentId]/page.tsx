import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageMain } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { StatCard, type Stat } from "@/components/ui/stat-card";
import { cn } from "@/lib/cn";
import { findStudent, statusTone, students, threeYearMax, type Student } from "../students";
import { activitiesOf } from "./activities";

export function generateStaticParams() {
  return students.map(({ id }) => ({ studentId: id }));
}

export const metadata: Metadata = { title: "학생 상세" };

/** 학번을 읽는 부분만 Suspense로 감싸 화면 틀은 미리 받아 둘 수 있게 한다. */
export default function StudentDetailPage({ params }: PageProps<"/teacher/students/[studentId]">) {
  return (
    <PageMain>
      <Suspense fallback={<DetailSkeleton />}>
        <StudentDetail params={params} />
      </Suspense>
    </PageMain>
  );
}

function DetailSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-gutter-md">
      <span className="sr-only">학생 정보를 불러오는 중입니다.</span>
      <div className="h-12 w-64 rounded-md bg-surface-container-high" />
      <div className="h-80 rounded-md lg:rounded-lg bg-surface-container-lowest" />
    </div>
  );
}

async function StudentDetail({ params }: { params: Promise<{ studentId: string }> }) {
  const student = findStudent((await params).studentId);
  if (!student) notFound();

  return (
    <>
      <div className="flex flex-col gap-gutter-sm">
        <Breadcrumb items={["교사", "담당 학생", student.name]} />
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm lg:gap-gutter-md">
          <div className="flex items-center gap-gutter-sm lg:gap-gutter-md min-w-0 max-lg:w-full">
            <div className="w-12 h-12 rounded-full bg-serenity/40 text-on-serenity dark:text-serenity flex items-center justify-center font-headline text-headline-md shrink-0">
              {student.name[0]}
            </div>
            <div className="flex lg:flex-wrap items-center gap-gutter-sm min-w-0 max-lg:flex-1 max-lg:justify-between">
              <div className="min-w-0">
                <h1 className="font-headline text-headline-lg text-on-surface tabular-nums truncate">
                  {student.name} {student.id}
                </h1>
                <p className="font-body text-body-sm text-on-surface-variant lg:hidden">
                  2학년 1반 · 정담임 이서연
                </p>
              </div>
              <Badge tone={statusTone[student.status]} className="shrink-0">
                {student.status}
              </Badge>
            </div>
          </div>
          <div className="max-lg:w-full max-lg:grid max-lg:grid-cols-2 lg:flex lg:items-center gap-gutter-sm">
            <Button
              variant="secondary"
              size="compact"
              dialog="points-grant"
              className="gap-gutter-xs max-lg:rounded-sm max-lg:px-gutter-sm"
            >
              <Icon name="stars" className="text-[18px] text-primary" />
              상벌점 부여
            </Button>
            <Button
              variant="primary"
              size="md"
              dialog="record-register"
              className="gap-gutter-xs max-lg:rounded-sm max-lg:px-gutter-sm"
            >
              <Icon name="add" className="text-[18px]" />
              실적 직접 등록
            </Button>
          </div>
        </div>
      </div>
      <ThreeYearScores student={student} />
      <section
        aria-label="봉사 및 상벌점 요약"
        className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm lg:gap-gutter-md items-stretch"
      >
        {statsOf(student).map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </section>
      <RecentActivities student={student} />
    </>
  );
}

function statsOf(student: Student): Stat[] {
  return [
    {
      title: "봉사",
      icon: "volunteer_activism",
      iconClass: "bg-serenity/30 text-on-serenity dark:text-serenity",
      value: `${student.volunteer} / 85h`,
    },
    {
      title: "상점",
      icon: "add_circle",
      iconClass: "bg-primary-soft text-primary",
      value: `+${student.merit}`,
      valueClass: "text-primary",
    },
    {
      title: "벌점",
      icon: "remove_circle",
      iconClass: "bg-error-container text-error",
      value: student.demerit > 0 ? `−${student.demerit}` : "0",
      valueClass: student.demerit > 0 ? "text-error" : undefined,
    },
    {
      title: "누적 벌점",
      icon: "shield",
      iconClass: "bg-surface-container text-on-surface-variant",
      value: `${student.demerit} 점`,
    },
  ];
}

const cellClass = "px-gutter-md py-gutter-sm text-right whitespace-nowrap";
const headClass =
  "px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant whitespace-nowrap";

function ThreeYearScores({ student }: { student: Student }) {
  const max = Object.values(threeYearMax).reduce((sum, value) => sum + value, 0);
  const total = `${student.threeYearTotal.toLocaleString("ko-KR")} / ${max.toLocaleString("ko-KR")}`;

  return (
    <Card
      aria-label="3년 누적 · 졸업 최종 인증 미리보기"
      className="gap-gutter-sm lg:gap-gutter-md"
    >
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm max-lg:pb-gutter-xs max-lg:border-b border-outline-variant/40">
        <h2 className="font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface">
          <span className="lg:hidden">3년 누적 인증 미리보기</span>
          <span className="max-lg:hidden">3년 누적 · 졸업 최종 인증 미리보기</span>
        </h2>
        <span className="font-label text-label-md text-primary lg:text-on-surface-variant tabular-nums">
          <span className="max-lg:sr-only">누적 총점 </span>
          {total}
        </span>
      </div>
      <ul className="flex flex-col gap-gutter-xs lg:hidden">
        {student.areas.map(({ name, firstYear, score, grade }) => (
          <li
            key={name}
            className={cn(
              "rounded-sm p-gutter-sm flex items-center justify-between gap-gutter-sm",
              grade === "미달" ? "bg-warning-container/40" : "bg-surface-container-low",
            )}
          >
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-gutter-xs">
                <span className="font-label text-label-lg text-on-surface">{name}</span>
                {grade === "미달" ? <ShortMark /> : null}
              </div>
              <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                1학년 {firstYear} · 2학년 {score} · 3학년 —
              </span>
            </div>
            <div className="flex flex-col items-end shrink-0 tabular-nums">
              <span
                className={cn(
                  "font-title text-title-md",
                  grade === "미달" ? "text-warning" : "text-on-surface",
                )}
              >
                {firstYear + score}
              </span>
              <span className="font-label text-label-sm text-on-surface-variant">
                / {threeYearMax[name]}
              </span>
            </div>
          </li>
        ))}
      </ul>
      <table className="w-full border-collapse text-left max-lg:hidden">
        <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
          <tr>
            <th scope="col" className={headClass}>
              영역
            </th>
            {["1학년", "2학년", "3학년", "누적", "3년 만점"].map((column) => (
              <th key={column} scope="col" className={cn(headClass, "text-right")}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-outline-variant/30 font-body text-body-md text-on-surface-variant tabular-nums">
          {student.areas.map(({ name, firstYear, score, grade }) => {
            const scoreClass = grade === "미달" ? "text-warning" : "text-on-surface";
            return (
              <tr key={name} className={grade === "미달" ? "bg-warning-container/20" : undefined}>
                <td className="px-gutter-md py-gutter-sm whitespace-nowrap">
                  <div className="flex items-center gap-gutter-xs">
                    <span className="font-title text-title-md text-on-surface">{name}</span>
                    {grade === "미달" ? <ShortMark /> : null}
                  </div>
                </td>
                <td className={cellClass}>{firstYear}</td>
                <td className={cn(cellClass, scoreClass)}>{score}</td>
                <td className={cellClass}>—</td>
                <td className={cn(cellClass, "font-title text-title-md", scoreClass)}>
                  {firstYear + score}
                </td>
                <td className={cellClass}>{threeYearMax[name]}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}

function ShortMark() {
  return (
    <span className="inline-flex items-center px-1.5 py-0.5 rounded-sm bg-warning-container text-on-warning-container font-label text-label-sm lg:text-label-md">
      미달
    </span>
  );
}

function RecentActivities({ student }: { student: Student }) {
  const activities = activitiesOf(student);

  return (
    <Card aria-label="증빙·상벌점·봉사 이력" className="gap-gutter-sm lg:gap-gutter-md">
      <div className="flex items-center justify-between gap-gutter-sm max-lg:pb-gutter-xs max-lg:border-b border-outline-variant/40">
        <h2 className="font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface">
          증빙·상벌점·봉사
        </h2>
        <span className="font-label text-label-md text-on-surface-variant tabular-nums">
          최근 활동 {activities.length}건
        </span>
      </div>
      {activities.length > 0 ? (
        <ul className="divide-y divide-outline-variant/30">
          {activities.map((activity) => (
            <li
              key={activity.title}
              className="py-gutter-sm max-lg:first:pt-0 max-lg:last:pb-0 flex items-center justify-between gap-gutter-sm lg:gap-gutter-md"
            >
              <div className="flex items-center gap-gutter-md min-w-0">
                <div
                  className={cn(
                    "w-9 h-9 rounded-md flex items-center justify-center shrink-0 max-lg:hidden",
                    activity.iconClass,
                  )}
                >
                  <Icon name={activity.icon} className="text-[18px]" />
                </div>
                <div className="min-w-0 flex flex-col lg:gap-0.5">
                  <div className="flex items-center gap-gutter-xs lg:gap-gutter-sm font-label text-label-lg lg:font-title lg:text-title-md">
                    <span className="text-on-surface truncate">{activity.title}</span>
                    {activity.amount ? (
                      <span className={cn("tabular-nums shrink-0", activity.amountClass)}>
                        {activity.amount}
                      </span>
                    ) : null}
                  </div>
                  <span className="font-body text-body-sm lg:font-label lg:text-label-md text-on-surface-variant tabular-nums truncate">
                    {activity.caption}
                  </span>
                </div>
              </div>
              <Badge
                tone={activity.tone}
                className="shrink-0 whitespace-nowrap max-lg:text-label-sm"
              >
                {activity.status}
              </Badge>
            </li>
          ))}
        </ul>
      ) : (
        <p className="font-body text-body-md text-on-surface-variant">
          아직 등록된 활동이 없습니다.
        </p>
      )}
    </Card>
  );
}

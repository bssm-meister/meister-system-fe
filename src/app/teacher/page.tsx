import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageMain, PageTitle } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { ProgressBar } from "@/components/ui/progress-bar";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { StatCard, type Stat } from "@/components/ui/stat-card";
import { cn } from "@/lib/cn";
import { teacherCaption } from "./class-info";

export const metadata: Metadata = { title: "대시보드" };

type DashboardStat = Stat & {
  mobile: { valueClass: string; caption: string };
};

const stats: DashboardStat[] = [
  {
    title: "미심사 증빙",
    icon: "pending_actions",
    iconClass: "bg-warning-container text-warning",
    value: "12",
    mobile: { valueClass: "text-warning", caption: "우선 처리 필요" },
  },
  {
    title: "이의신청",
    icon: "gavel",
    iconClass: "bg-appeal-container text-appeal",
    value: "3",
    mobile: { valueClass: "text-appeal", caption: "7일 이내 답변" },
  },
  {
    title: "봉사 신청",
    icon: "volunteer_activism",
    iconClass: "bg-info-container text-info",
    value: "7",
    mobile: { valueClass: "text-on-surface", caption: "확인 대기 중" },
  },
  {
    title: "인증 가능",
    scope: "2학년 1반",
    icon: "verified",
    iconClass: "bg-success-container text-success",
    value: "22",
    unit: "/ 28명",
    mobile: { valueClass: "text-on-primary-soft", caption: "2학년 1반" },
  },
];

const columns: Array<{ caption: string; className?: string }> = [
  { caption: "학생" },
  { caption: "누적 벌점", className: "text-right" },
  { caption: "단계" },
  { caption: "최근 발생" },
  { caption: "수신" },
];

const warnings: Array<{
  id: string;
  name: string;
  demerit: number;
  stage: 1 | 2;
  lastOccurred: string;
}> = [
  { id: "2104", name: "정우진", demerit: 21, stage: 2, lastOccurred: "2026.11.21" },
  { id: "2112", name: "한소희", demerit: 12, stage: 1, lastOccurred: "2026.11.15" },
  { id: "2119", name: "오태민", demerit: 10, stage: 1, lastOccurred: "2026.11.09" },
];

const classStatus = [
  { label: "인증 가능", count: 22, className: "bg-success-container/60 text-on-success-container" },
  { label: "검토중", count: 4, className: "bg-info-container/60 text-on-info-container" },
  { label: "보완 필요", count: 2, className: "bg-warning-container/60 text-on-warning-container" },
];

const monthlyRates = [
  { month: "3월", rate: 100, barClass: "bg-success" },
  { month: "4월", rate: 100, barClass: "bg-success" },
  { month: "5월", rate: 92, barClass: "bg-primary" },
  { month: "6월", rate: 78, barClass: "bg-primary" },
  { month: "7월", rate: 64, barClass: "bg-serenity" },
];

const semesterRates = [
  { semester: "1학기", rate: 71, barClass: "bg-serenity", valueClass: "text-on-surface" },
  { semester: "2학기", rate: 79, barClass: "bg-primary", valueClass: "text-primary" },
];

export default function TeacherDashboardPage() {
  return (
    <PageMain>
      <div className="flex flex-col gap-gutter-sm">
        <Breadcrumb items={["교사", "대시보드"]} />
        <div className="flex flex-wrap items-end lg:items-center justify-between gap-gutter-md">
          <div className="max-lg:contents lg:flex lg:flex-wrap lg:items-center gap-gutter-md">
            <PageTitle mobileTitle="교사 대시보드" mobileCaption={teacherCaption}>
              대시보드
            </PageTitle>
            <SegmentedTabs
              label="조회 기간"
              mobile="fill"
              className="max-lg:order-last"
              items={[{ label: "당해 학년도" }, { label: "3년 누적" }]}
            />
          </div>
          <Link
            href="/teacher/evidence"
            className={buttonClass({
              variant: "text",
              size: "compact",
              className: "gap-gutter-xs max-lg:min-h-0 max-lg:px-0 max-lg:py-1",
            })}
          >
            증빙 심사로
            <Icon name="arrow_forward" className="text-[18px]" />
          </Link>
        </div>
      </div>
      <section
        aria-label="교사 핵심 지표"
        className="grid grid-cols-4 gap-gutter-md items-stretch max-lg:hidden"
      >
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </section>
      <section aria-label="주요 현황" className="grid grid-cols-2 gap-gutter-sm lg:hidden">
        {stats.map(({ title, value, unit, scope, mobile }) => (
          <div
            key={title}
            className={cn(
              "rounded-md border p-gutter-md flex flex-col gap-1",
              scope
                ? "bg-primary-soft border-primary/20 text-on-primary-soft"
                : "bg-surface-container-lowest border-outline-variant/60 text-on-surface-variant",
            )}
          >
            <span className="font-label text-label-md">{title}</span>
            <span className={cn("font-headline text-headline-lg tabular-nums", mobile.valueClass)}>
              {value}
              {unit ? ` ${unit}` : null}
            </span>
            <span className="font-body text-body-sm">{mobile.caption}</span>
          </div>
        ))}
      </section>
      <Card aria-label="벌점 단계 경고" className="max-lg:gap-gutter-sm lg:p-0! overflow-hidden">
        <div className="max-lg:pb-gutter-xs lg:px-gutter-lg lg:py-gutter-md border-b border-outline-variant/40 flex items-center justify-between gap-gutter-sm">
          <div className="max-lg:contents lg:flex lg:items-center gap-gutter-sm">
            <h2 className="font-title text-title-md lg:text-title-lg text-on-surface">
              벌점 단계 경고
              <span className="block lg:hidden font-body text-body-sm text-on-surface-variant">
                10점 1단계 · 20점 2단계
              </span>
            </h2>
            <Badge
              tone="error"
              className="tabular-nums shrink-0 max-lg:rounded-full max-lg:py-0.5 max-lg:text-label-sm"
            >
              {warnings.length}명
            </Badge>
          </div>
          <span className="font-body text-body-sm text-on-surface-variant max-lg:hidden">
            10점 1단계 · 20점 2단계
          </span>
        </div>
        <ul className="flex flex-col gap-gutter-sm lg:hidden">
          {warnings.map((student) => (
            <li key={student.id}>
              <Link
                href={`/teacher/students/${student.id}`}
                className="rounded-sm bg-surface-container-low p-gutter-sm flex items-center justify-between gap-gutter-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="flex flex-col min-w-0">
                  <span className="font-label text-label-lg text-on-surface truncate">
                    {student.name} {student.id}
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant truncate">
                    {student.lastOccurred} · 정담임·부담임 · {student.demerit}점
                  </span>
                </span>
                <Badge tone={stageTone(student.stage)} size="sm">
                  {student.stage}단계
                </Badge>
              </Link>
            </li>
          ))}
        </ul>
        <div className="max-lg:hidden">
          <table className="w-full border-collapse text-left">
            <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
              <tr>
                {columns.map((item) => (
                  <th
                    key={item.caption}
                    scope="col"
                    className={cn(
                      "px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant whitespace-nowrap",
                      item.className,
                    )}
                  >
                    {item.caption}
                  </th>
                ))}
                <th
                  scope="col"
                  className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant text-right whitespace-nowrap"
                >
                  <span className="sr-only">상세</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {warnings.map((student) => (
                <tr
                  key={student.id}
                  className="hover:bg-surface-container-low/50 transition-colors duration-state-change"
                >
                  <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                    <div className="flex items-center gap-gutter-sm">
                      <span className="font-title text-title-md text-on-surface">
                        {student.name}
                      </span>
                      <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                        {student.id}
                      </span>
                    </div>
                  </td>
                  <td
                    className={cn(
                      "px-gutter-md py-gutter-md font-title text-title-md text-right tabular-nums whitespace-nowrap",
                      student.stage === 2 ? "text-error" : "text-warning",
                    )}
                  >
                    {student.demerit}점
                  </td>
                  <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                    <Badge tone={stageTone(student.stage)}>{student.stage}단계</Badge>
                  </td>
                  <td className="px-gutter-md py-gutter-md font-body text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap">
                    {student.lastOccurred}
                  </td>
                  <td className="px-gutter-md py-gutter-md font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                    정담임·부담임
                  </td>
                  <td className="px-gutter-md py-gutter-md text-right whitespace-nowrap">
                    <Link
                      href={`/teacher/students/${student.id}`}
                      className="font-label text-label-md text-primary hover:underline"
                    >
                      상세 보기
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card aria-label="학급 인증 달성률" className="gap-gutter-sm lg:hidden">
        <header className="flex items-center justify-between gap-gutter-sm">
          <div className="flex flex-col">
            <h2 className="font-title text-title-md text-on-surface">학급 인증 달성률</h2>
            <span className="font-body text-body-sm text-on-surface-variant">2학년 1반 기준</span>
          </div>
          <span className="font-headline text-headline-md text-primary tabular-nums">78.6%</span>
        </header>
        <ProgressBar value={22} max={28} size="lg" />
        <dl className="grid grid-cols-3 gap-gutter-xs pt-gutter-xs">
          {classStatus.map((status) => (
            <div
              key={status.label}
              className={cn(
                "rounded-sm px-gutter-sm py-gutter-xs flex flex-col items-center",
                status.className,
              )}
            >
              <dt className="font-label text-label-sm">{status.label}</dt>
              <dd className="font-label text-label-lg tabular-nums">{status.count}명</dd>
            </div>
          ))}
        </dl>
      </Card>
      <section
        aria-label="학급 인증 달성률"
        className="bg-surface-container-lowest rounded-lg p-gutter-lg grid grid-cols-12 gap-gutter-lg max-lg:hidden"
      >
        <div className="col-span-6 flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-lg text-on-surface">학급 인증 달성률</h2>
            <span className="font-label text-label-md text-on-surface-variant">2학년 1반 기준</span>
          </div>
          {semesterRates.map(({ semester, rate, barClass, valueClass }) => (
            <div key={semester} className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-body text-body-md text-on-surface">{semester}</span>
                <span className={cn("font-title text-title-md tabular-nums", valueClass)}>
                  {rate}%
                </span>
              </div>
              <ProgressBar
                value={rate}
                size="lg"
                label={`${semester} 달성률`}
                barClassName={barClass}
              />
            </div>
          ))}
        </div>
        <div className="col-span-6 pl-gutter-lg border-l border-outline-variant/40 flex flex-col gap-gutter-md">
          <h3 className="font-title text-title-md text-on-surface">3학년 · 1학기 월별 평가 현황</h3>
          <div className="flex flex-col gap-gutter-sm">
            {monthlyRates.map(({ month, rate, barClass }) => (
              <div key={month} className="flex items-center gap-gutter-sm">
                <span className="font-label text-label-md text-on-surface-variant w-8 shrink-0 tabular-nums">
                  {month}
                </span>
                <ProgressBar value={rate} size="md" barClassName={barClass} />
                <span className="font-label text-label-md text-on-surface w-10 text-right tabular-nums shrink-0">
                  {rate}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PageMain>
  );
}

function stageTone(stage: 1 | 2) {
  return stage === 2 ? "error" : "warning";
}

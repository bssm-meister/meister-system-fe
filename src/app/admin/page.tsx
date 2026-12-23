import type { Metadata } from "next";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageMain, PageTitle } from "@/components/shell/page-layout";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { ProgressBar } from "@/components/ui/progress-bar";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "대시보드" };

const totalStudents = 284;
const certifiedStudents = 202;
const certifiedPercent = Math.round((certifiedStudents / totalStudents) * 100);

const grades = [
  { grade: "1학년", enrolled: 96, certified: 64, needsWork: 22, reviewing: 10 },
  { grade: "2학년", enrolled: 95, certified: 68, needsWork: 19, reviewing: 8 },
  { grade: "3학년", enrolled: 93, certified: 70, needsWork: 16, reviewing: 7 },
];

/** 미달 학생이 많은 영역부터 */
const shortfalls = [
  { area: "외국어 능력", students: 31 },
  { area: "인성/직업의식", students: 22 },
  { area: "직업기초능력", students: 14 },
  { area: "전문기술역량", students: 9 },
  { area: "인문학적 소양", students: 4 },
];

const activities: Array<{
  kind: string;
  tone: BadgeTone;
  text: string;
  /** 모바일에서 한 줄에 들어가는 말 */
  shortText: string;
  time: string;
}> = [
  {
    kind: "MERITS",
    tone: "error",
    text: "박지훈 교사 · 2학년 1반 정우진(2104) 기숙사 무단 외출 벌점 −5 부여",
    shortText: "박지훈 교사 · 정우진(2104) 벌점 −5 부여",
    time: "10분 전",
  },
  {
    kind: "SUBMISSIONS",
    tone: "primary",
    text: "이서연 정담임 · 2학년 1반 전문기술역량 증빙 5건 일괄 확정",
    shortText: "이서연 정담임 · 전문기술역량 증빙 5건 확정",
    time: "42분 전",
  },
  {
    kind: "SYSTEM",
    tone: "serenity",
    text: "2026학년도 전교생 284명 인증 점수 일괄 재계산 완료",
    shortText: "전교생 284명 인증 점수 일괄 재계산 완료",
    time: "2시간 전",
  },
  {
    kind: "MERITS",
    tone: "error",
    text: "최유나 교사 · 2학년 1반 오태민(2119) 수업 중 휴대전화 사용 벌점 −5 부여",
    shortText: "최유나 교사 · 오태민(2119) 벌점 −5 부여",
    time: "어제",
  },
];

export default function AdminDashboardPage() {
  return (
    <PageMain>
      <div className="flex flex-col gap-gutter-sm">
        <Breadcrumb items={["관리자", "대시보드"]} />
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm lg:gap-gutter-md">
          <PageTitle mobileTitle="학교 전체 현황" mobileCaption="관리자 · 2026 학년도">
            대시보드
          </PageTitle>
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
              dialog="score-recalculate"
              smallOnMobile
              className="max-lg:min-h-10"
            >
              <Icon name="refresh" className="text-[16px] lg:text-[18px] text-primary" />
              전교생 점수 재계산
            </Button>
          </div>
        </div>
      </div>
      <section
        aria-label="전교생 인증 현황"
        className="rounded-md bg-primary-container text-on-primary-container p-gutter-md flex flex-col gap-gutter-sm lg:hidden"
      >
        <div className="flex items-center justify-between gap-gutter-sm">
          <span className="font-label text-label-md">2026학년도 전체 인증 가능 현황</span>
          <span className="font-title text-title-lg tabular-nums">{certifiedPercent}%</span>
        </div>
        <p className="font-headline text-headline-md tabular-nums">
          전교생 {totalStudents}명 중 {certifiedStudents}명 인증 가능
        </p>
        <div className="h-2.5 rounded-full bg-surface-container-lowest/40 overflow-hidden">
          <div
            className="h-full rounded-full bg-primary"
            style={{ width: `${certifiedPercent}%` }}
          />
        </div>
      </section>
      <GradeDistribution />
      <div className="grid lg:grid-cols-2 gap-gutter-md items-stretch">
        <Card aria-label="영역별 미달 학생" className="gap-gutter-sm lg:gap-gutter-md">
          <CardHeader title="영역별 미달 학생">
            <span className="font-label text-label-md text-on-surface-variant">누적 기준</span>
          </CardHeader>
          <ul className="flex flex-col gap-gutter-sm">
            {shortfalls.map(({ area, students }, index) => (
              <li key={area} className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-md text-on-surface">{area}</span>
                  <span
                    className={cn(
                      "font-label lg:font-title text-label-lg lg:text-title-md tabular-nums",
                      index === 0 ? "text-warning" : "text-on-surface",
                    )}
                  >
                    {students}명
                  </span>
                </div>
                <ProgressBar
                  value={students}
                  max={shortfalls[0].students}
                  size="md"
                  barClassName={index === 0 ? "bg-warning" : "bg-primary"}
                />
              </li>
            ))}
          </ul>
        </Card>
        <Card
          aria-label="벌점 단계 초과"
          className="lg:justify-between gap-gutter-sm lg:gap-gutter-md"
        >
          <div className="flex flex-col gap-gutter-sm lg:gap-gutter-md">
            <CardHeader title="벌점 단계 초과" divided={false}>
              <Badge tone="error" className="max-lg:py-0.5 max-lg:text-label-sm">
                전교생
              </Badge>
            </CardHeader>
            <div className="grid grid-cols-2 gap-gutter-sm lg:gap-gutter-md">
              <div className="bg-warning-container/40 rounded-sm lg:rounded-md p-gutter-sm lg:p-gutter-md flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-warning-container">
                  1단계 · 10점↑
                </span>
                <span className="font-headline text-headline-md lg:text-headline-lg text-warning tabular-nums">
                  14명
                </span>
              </div>
              <div className="bg-error-container/50 rounded-sm lg:rounded-md p-gutter-sm lg:p-gutter-md flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-error-container">
                  2단계 · 20점↑
                </span>
                <span className="font-headline text-headline-md lg:text-headline-lg text-error tabular-nums">
                  3명
                </span>
              </div>
            </div>
          </div>
          <div
            role="note"
            className="lg:rounded-md lg:bg-surface-container-low lg:p-gutter-md flex items-start gap-gutter-sm"
          >
            <Icon
              name="notifications_active"
              className="text-[18px] text-primary mt-0.5 shrink-0 max-lg:hidden"
            />
            <p className="font-body text-body-sm text-on-surface-variant text-pretty">
              이번 주 새로 넘은 학생 2명 · 정담임·부담임에게 알림 발송됨
            </p>
          </div>
        </Card>
      </div>
      <Card aria-label="최근 시스템 활동" className="gap-gutter-sm lg:gap-gutter-md">
        <CardHeader title="최근 시스템 활동">
          <span className="font-label text-label-md text-on-surface-variant">실시간 감사 로그</span>
        </CardHeader>
        <ul className="divide-y divide-outline-variant/30">
          {activities.map(({ kind, tone, text, shortText, time }) => (
            <li
              key={text}
              className="py-gutter-xs lg:py-gutter-sm max-lg:first:pt-0 max-lg:last:pb-0 flex max-lg:flex-row-reverse items-center justify-between lg:justify-start gap-gutter-sm"
            >
              <Badge tone={tone} className="shrink-0 max-lg:py-0.5 max-lg:text-label-sm">
                {kind}
              </Badge>
              <div className="flex-1 min-w-0 flex max-lg:flex-col lg:items-center lg:justify-between lg:gap-gutter-md">
                <span className="font-body text-body-md text-on-surface truncate">
                  <span className="lg:hidden">{shortText}</span>
                  <span className="max-lg:hidden">{text}</span>
                </span>
                <span className="font-body text-body-sm lg:font-label lg:text-label-md text-on-surface-variant tabular-nums shrink-0">
                  {time}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </PageMain>
  );
}

const cellClass = "px-gutter-md py-gutter-sm text-right whitespace-nowrap";
const headClass =
  "px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant whitespace-nowrap";

function GradeDistribution() {
  return (
    <Card aria-label="학년별 인증 분포" className="gap-gutter-sm lg:gap-gutter-md">
      <div className="lg:hidden">
        <CardHeader title="학년별 인증 분포" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-gutter-md max-lg:hidden">
        <div className="flex flex-col gap-1">
          <span className="font-label text-label-md text-on-surface-variant">
            2026학년도 전체 인증 가능 현황
          </span>
          <h2 className="font-headline text-headline-md text-on-surface tabular-nums">
            전교생 {totalStudents}명 중 {certifiedStudents}명 인증 가능 · {certifiedPercent}%
          </h2>
        </div>
        <div className="w-64 flex flex-col gap-1">
          <ProgressBar value={certifiedPercent} size="lg" />
          <div className="flex justify-between font-label text-label-md text-on-surface-variant tabular-nums">
            <span>인증 가능 {certifiedStudents}명</span>
            <span>목표 100%</span>
          </div>
        </div>
      </div>
      <ul className="flex flex-col gap-gutter-xs lg:hidden">
        {grades.map(({ grade, enrolled, certified, needsWork, reviewing }) => (
          <li
            key={grade}
            className="rounded-sm bg-surface-container-low p-gutter-sm flex items-center justify-between gap-gutter-sm"
          >
            <div className="flex flex-col min-w-0">
              <span className="font-label text-label-lg text-on-surface">{grade}</span>
              <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                재적 {enrolled}명 · 보완 {needsWork}명 · 검토중 {reviewing}명
              </span>
            </div>
            <Badge tone="primary" size="sm" className="tabular-nums">
              가능 {certified}명
            </Badge>
          </li>
        ))}
      </ul>
      <table className="w-full border-collapse text-left max-lg:hidden">
        <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
          <tr>
            <th scope="col" className={headClass}>
              학년
            </th>
            {["재적", "인증 가능", "보완 필요", "검토중"].map((column) => (
              <th key={column} scope="col" className={cn(headClass, "text-right")}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-outline-variant/30 font-body text-body-md text-on-surface-variant tabular-nums">
          {grades.map(({ grade, enrolled, certified, needsWork, reviewing }) => (
            <tr key={grade}>
              <td className="px-gutter-md py-gutter-sm whitespace-nowrap font-title text-title-md text-on-surface">
                {grade}
              </td>
              <td className={cellClass}>{enrolled}명</td>
              <td className={cn(cellClass, "font-title text-title-md text-primary")}>
                {certified}명
              </td>
              <td className={cn(cellClass, "text-warning")}>{needsWork}명</td>
              <td className={cellClass}>{reviewing}명</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

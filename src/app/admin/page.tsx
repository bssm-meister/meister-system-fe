import type { Metadata } from "next";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "대시보드" };

const columns: Array<{ caption: string; className?: string }> = [
  { caption: "학년" },
  { caption: "재적", className: "text-right" },
  { caption: "인증 가능", className: "text-right" },
  { caption: "보완 필요", className: "text-right" },
  { caption: "검토중", className: "text-right" },
];

const rows = [
  { grade: "1학년", enrolled: "96명", certification: "64명", needsWork: "22명", reviewing: "10명" },
  { grade: "2학년", enrolled: "95명", certification: "68명", needsWork: "19명", reviewing: "8명" },
  { grade: "3학년", enrolled: "93명", certification: "70명", needsWork: "16명", reviewing: "7명" },
];

const shortfalls: Array<{
  text: string;
  title: string;
  className: string;
  content: React.ReactNode;
}> = [
  {
    text: "외국어 능력",
    title: "31명",
    className: "text-warning",
    content: <div className="h-full bg-warning rounded-full" style={{ width: "100%" }} />,
  },
  {
    text: "인성/직업의식",
    title: "22명",
    className: "text-on-surface",
    content: <div className="h-full bg-primary rounded-full" style={{ width: "71%" }} />,
  },
  {
    text: "직업기초능력",
    title: "14명",
    className: "text-on-surface",
    content: <div className="h-full bg-primary rounded-full" style={{ width: "45%" }} />,
  },
  {
    text: "전문기술역량",
    title: "9명",
    className: "text-on-surface",
    content: <div className="h-full bg-primary rounded-full" style={{ width: "29%" }} />,
  },
  {
    text: "인문학적 소양",
    title: "4명",
    className: "text-on-surface",
    content: <div className="h-full bg-primary rounded-full" style={{ width: "13%" }} />,
  },
];

const activities: Array<{ text: string; badgeTone: BadgeTone; text2: string; caption: string }> = [
  {
    text: "MERITS",
    badgeTone: "error",
    text2: "박지훈 교사 · 2학년 1반 정우진(2104) 기숙사 무단 외출 벌점 −5 부여",
    caption: "10분 전",
  },
  {
    text: "SUBMISSIONS",
    badgeTone: "primary",
    text2: "이서연 정담임 · 2학년 1반 전문기술역량 증빙 5건 일괄 확정",
    caption: "42분 전",
  },
  {
    text: "SYSTEM",
    badgeTone: "serenity",
    text2: "2026학년도 전교생 284명 인증 점수 일괄 재계산 완료",
    caption: "2시간 전",
  },
  {
    text: "MERITS",
    badgeTone: "error",
    text2: "최유나 교사 · 2학년 1반 오태민(2119) 수업 중 휴대전화 사용 벌점 −5 부여",
    caption: "어제",
  },
];

export default function AdminDashboardPage() {
  return (
    <main className="flex-1 min-w-0 p-gutter-lg flex flex-col gap-gutter-lg">
      <div className="flex flex-col gap-gutter-sm">
        <nav
          aria-label="경로"
          className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant"
        >
          <span>관리자</span>
          <span aria-hidden="true">›</span>
          <span className="text-on-surface">대시보드</span>
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <h1 className="font-headline text-headline-lg text-on-surface">대시보드</h1>
          <div className="flex items-center gap-gutter-sm">
            <Button
              variant="secondary"
              size="compact"
              dialog="stats-export"
              className="gap-gutter-xs"
            >
              <Icon name="download" className="text-[18px] text-primary" />
              통계 내보내기
            </Button>
            <Button
              variant="secondary"
              size="compact"
              dialog="score-recalculate"
              className="gap-gutter-xs"
            >
              <Icon name="refresh" className="text-[18px] text-primary" />
              전교생 점수 재계산
            </Button>
          </div>
        </div>
      </div>
      <section
        aria-label="전교생 인증 현황 및 학년별 분포"
        className="bg-surface-container-lowest rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
      >
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-variant">
              2026학년도 전체 인증 가능 현황
            </span>
            <h2 className="font-headline text-headline-md text-on-surface tabular-nums">
              전교생 284명 중 202명 인증 가능 · 71%
            </h2>
          </div>
          <div className="w-64 flex flex-col gap-1">
            <div className="w-full h-2.5 rounded-full bg-surface-container overflow-hidden">
              <div className="h-full bg-primary rounded-full" style={{ width: "71%" }} />
            </div>
            <div className="flex justify-between font-label text-label-md text-on-surface-variant tabular-nums">
              <span>인증 가능 202명</span>
              <span>목표 100%</span>
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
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
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {rows.map((item) => (
                <tr key={item.grade}>
                  <td className="px-gutter-md py-gutter-sm whitespace-nowrap">
                    <span className="font-title text-title-md text-on-surface">{item.grade}</span>
                  </td>
                  <td className="px-gutter-md py-gutter-sm text-right whitespace-nowrap">
                    <span className="font-body text-body-md text-on-surface-variant tabular-nums">
                      {item.enrolled}
                    </span>
                  </td>
                  <td className="px-gutter-md py-gutter-sm text-right whitespace-nowrap">
                    <span className="font-title text-title-md text-primary tabular-nums">
                      {item.certification}
                    </span>
                  </td>
                  <td className="px-gutter-md py-gutter-sm text-right whitespace-nowrap">
                    <span className="font-body text-body-md text-warning tabular-nums">
                      {item.needsWork}
                    </span>
                  </td>
                  <td className="px-gutter-md py-gutter-sm text-right whitespace-nowrap">
                    <span className="font-body text-body-md text-on-surface-variant tabular-nums">
                      {item.reviewing}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <div className="grid grid-cols-2 gap-gutter-md items-stretch">
        <section
          aria-label="영역별 미달 학생"
          className="h-full bg-surface-container-lowest rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-headline-md text-on-surface">영역별 미달 학생</h2>
            <span className="font-label text-label-md text-on-surface-variant">누적 기준</span>
          </div>
          <div className="flex flex-col gap-gutter-sm">
            {shortfalls.map((item) => (
              <div key={item.text} className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-md text-on-surface">{item.text}</span>
                  <span className={cn("font-title text-title-md tabular-nums", item.className)}>
                    {item.title}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                  {item.content}
                </div>
              </div>
            ))}
          </div>
        </section>
        <section
          aria-label="벌점 단계 초과"
          className="h-full bg-surface-container-lowest rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md"
        >
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-on-surface">벌점 단계 초과</h2>
              <Badge tone="error">전교생</Badge>
            </div>
            <div className="grid grid-cols-2 gap-gutter-md">
              <div className="bg-warning-container/40 rounded-md p-gutter-md flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-warning-container">
                  1단계 · 10점↑
                </span>
                <span className="font-headline text-headline-lg text-warning tabular-nums">
                  14명
                </span>
              </div>
              <div className="bg-error-container/50 rounded-md p-gutter-md flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-error-container">
                  2단계 · 20점↑
                </span>
                <span className="font-headline text-headline-lg text-error tabular-nums">3명</span>
              </div>
            </div>
          </div>
          <div
            role="note"
            className="rounded-md bg-surface-container-low p-gutter-md flex items-start gap-gutter-sm"
          >
            <Icon
              name="notifications_active"
              className="text-[18px] text-primary mt-0.5 shrink-0"
            />
            <p className="font-body text-body-sm text-on-surface-variant text-pretty">
              이번 주 새로 넘은 학생 2명 · 정담임·부담임에게 알림 발송됨
            </p>
          </div>
        </section>
      </div>
      <section
        aria-label="최근 시스템 활동"
        className="bg-surface-container-lowest rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
      >
        <div className="flex items-center justify-between gap-gutter-sm">
          <h2 className="font-headline text-headline-md text-on-surface">최근 시스템 활동</h2>
          <span className="font-label text-label-md text-on-surface-variant">실시간 감사 로그</span>
        </div>
        <ul className="divide-y divide-outline-variant/30">
          {activities.map((item) => (
            <li
              key={item.text2}
              className="py-gutter-sm flex items-center justify-between gap-gutter-md"
            >
              <div className="flex items-center gap-gutter-sm min-w-0">
                <Badge tone={item.badgeTone} className="shrink-0">
                  {item.text}
                </Badge>
                <span className="font-body text-body-md text-on-surface truncate">
                  {item.text2}
                </span>
              </div>
              <span className="font-label text-label-md text-on-surface-variant tabular-nums shrink-0">
                {item.caption}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

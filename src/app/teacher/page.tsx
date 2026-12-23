import type { Metadata } from "next";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "대시보드" };

const stats: Array<{
  content: React.ReactNode;
  icon: string;
  className: string;
  content2: React.ReactNode;
  className2: string;
}> = [
  {
    content: <span className="font-title text-title-md text-on-surface-variant">미심사 증빙</span>,
    icon: "pending_actions",
    className: "bg-warning-container text-warning",
    content2: "12",
    className2: "font-headline text-headline-lg text-on-surface",
  },
  {
    content: <span className="font-title text-title-md text-on-surface-variant">이의신청</span>,
    icon: "gavel",
    className: "bg-appeal-container text-appeal",
    content2: "3",
    className2: "font-headline text-headline-lg text-on-surface",
  },
  {
    content: <span className="font-title text-title-md text-on-surface-variant">봉사 신청</span>,
    icon: "volunteer_activism",
    className: "bg-info-container text-info",
    content2: "7",
    className2: "font-headline text-headline-lg text-on-surface",
  },
  {
    content: (
      <div className="flex flex-col">
        <span className="font-title text-title-md text-on-surface-variant">인증 가능</span>
        <span className="font-label text-label-md text-on-surface-variant">2학년 1반</span>
      </div>
    ),
    icon: "verified",
    className: "bg-success-container text-success",
    content2: (
      <>
        <span className="font-headline text-headline-lg text-on-surface">22</span>
        <span className="font-title text-title-md text-on-surface-variant">/ 28명</span>
      </>
    ),
    className2: "flex items-baseline gap-gutter-xs whitespace-nowrap",
  },
];

const columns: Array<{ caption: string; className?: string }> = [
  { caption: "학생" },
  { caption: "누적 벌점", className: "text-right" },
  { caption: "단계" },
  { caption: "최근 발생" },
  { caption: "수신" },
];

const rows: Array<{
  student: string;
  studentCaption: string;
  demerit: string;
  demeritClass: string;
  stage: string;
  stageTone: BadgeTone;
  lastOccurred: string;
}> = [
  {
    student: "정우진",
    studentCaption: "2104",
    demerit: "21점",
    demeritClass: "text-error",
    stage: "2단계",
    stageTone: "error",
    lastOccurred: "2026.11.21",
  },
  {
    student: "한소희",
    studentCaption: "2112",
    demerit: "12점",
    demeritClass: "text-warning",
    stage: "1단계",
    stageTone: "warning",
    lastOccurred: "2026.11.15",
  },
  {
    student: "오태민",
    studentCaption: "2119",
    demerit: "10점",
    demeritClass: "text-warning",
    stage: "1단계",
    stageTone: "warning",
    lastOccurred: "2026.11.09",
  },
];

const monthlyRates: Array<{ caption: string; content: React.ReactNode; value: string }> = [
  {
    caption: "3월",
    content: <div className="h-full bg-success rounded-full" style={{ width: "100%" }} />,
    value: "100%",
  },
  {
    caption: "4월",
    content: <div className="h-full bg-success rounded-full" style={{ width: "100%" }} />,
    value: "100%",
  },
  {
    caption: "5월",
    content: <div className="h-full bg-primary rounded-full" style={{ width: "92%" }} />,
    value: "92%",
  },
  {
    caption: "6월",
    content: <div className="h-full bg-primary rounded-full" style={{ width: "78%" }} />,
    value: "78%",
  },
  {
    caption: "7월",
    content: <div className="h-full bg-serenity rounded-full" style={{ width: "64%" }} />,
    value: "64%",
  },
];

export default function TeacherDashboardPage() {
  return (
    <main className="flex-1 min-w-0 p-gutter-lg flex flex-col gap-gutter-lg">
      <div className="flex flex-col gap-gutter-sm">
        <nav
          aria-label="경로"
          className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant"
        >
          <span>교사</span>
          <span aria-hidden="true">›</span>
          <span className="text-on-surface">대시보드</span>
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-md">
            <h1 className="font-headline text-headline-lg text-on-surface">대시보드</h1>
            <SegmentedTabs
              label="조회 기간"
              items={[{ label: "당해 학년도" }, { label: "3년 누적" }]}
            />
          </div>
          <Button variant="text" size="compact" className="gap-gutter-xs">
            증빙 심사로
            <Icon name="arrow_forward" className="text-[18px]" />
          </Button>
        </div>
      </div>
      <section aria-label="교사 핵심 지표" className="grid grid-cols-4 gap-gutter-md items-stretch">
        {stats.map((item) => (
          <article
            key={item.icon}
            className="h-full bg-surface-container-lowest rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-sm"
          >
            <div className="flex items-center justify-between gap-gutter-xs">
              {item.content}
              <div
                className={cn(
                  "w-8 h-8 rounded-md flex items-center justify-center shrink-0",
                  item.className,
                )}
              >
                <Icon name={item.icon} className="text-[18px]" />
              </div>
            </div>
            <div className={cn("tabular-nums", item.className2)}>{item.content2}</div>
          </article>
        ))}
      </section>
      <section
        aria-label="벌점 단계 경고"
        className="bg-surface-container-lowest rounded-lg overflow-hidden flex flex-col"
      >
        <div className="px-gutter-lg py-gutter-md border-b border-outline-variant/40 flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <h2 className="font-title text-title-lg text-on-surface">벌점 단계 경고</h2>
            <Badge tone="error" className="tabular-nums">
              3명
            </Badge>
          </div>
          <span className="font-body text-body-sm text-on-surface-variant">
            10점 1단계 · 20점 2단계
          </span>
        </div>
        <div>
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
              {rows.map((item) => (
                <tr
                  key={item.student}
                  className="hover:bg-surface-container-low/50 transition-colors duration-state-change"
                >
                  <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                    <div className="flex items-center gap-gutter-sm">
                      <span className="font-title text-title-md text-on-surface">
                        {item.student}
                      </span>
                      <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                        {item.studentCaption}
                      </span>
                    </div>
                  </td>
                  <td
                    className={cn(
                      "px-gutter-md py-gutter-md font-title text-title-md text-right tabular-nums whitespace-nowrap",
                      item.demeritClass,
                    )}
                  >
                    {item.demerit}
                  </td>
                  <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                    <Badge tone={item.stageTone}>{item.stage}</Badge>
                  </td>
                  <td className="px-gutter-md py-gutter-md font-body text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap">
                    {item.lastOccurred}
                  </td>
                  <td className="px-gutter-md py-gutter-md font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                    정담임·부담임
                  </td>
                  <td className="px-gutter-md py-gutter-md text-right whitespace-nowrap">
                    <button
                      type="button"
                      className="font-label text-label-md text-primary hover:underline"
                    >
                      상세 보기
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section
        aria-label="학급 인증 달성률"
        className="bg-surface-container-lowest rounded-lg p-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg"
      >
        <div className="lg:col-span-6 flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-lg text-on-surface">학급 인증 달성률</h2>
            <span className="font-label text-label-md text-on-surface-variant">2학년 1반 기준</span>
          </div>
          <div className="flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-body text-body-md text-on-surface">1학기</span>
                <span className="font-title text-title-md text-on-surface tabular-nums">71%</span>
              </div>
              <div
                className="w-full h-2.5 rounded-full bg-surface-container overflow-hidden"
                role="progressbar"
                aria-valuenow={71}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="1학기 달성률"
              >
                <div className="h-full bg-serenity rounded-full" style={{ width: "71%" }} />
              </div>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-body text-body-md text-on-surface">2학기</span>
                <span className="font-title text-title-md text-primary tabular-nums">79%</span>
              </div>
              <div
                className="w-full h-2.5 rounded-full bg-surface-container overflow-hidden"
                role="progressbar"
                aria-valuenow={79}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="2학기 달성률"
              >
                <div className="h-full bg-primary rounded-full" style={{ width: "79%" }} />
              </div>
            </div>
          </div>
        </div>
        <div className="lg:col-span-6 lg:pl-gutter-lg lg:border-l border-outline-variant/40 flex flex-col gap-gutter-md">
          <h3 className="font-title text-title-md text-on-surface">3학년 · 1학기 월별 평가 현황</h3>
          <div className="flex flex-col gap-gutter-sm">
            {monthlyRates.map((item) => (
              <div key={item.caption} className="flex items-center gap-gutter-sm">
                <span className="font-label text-label-md text-on-surface-variant w-8 shrink-0 tabular-nums">
                  {item.caption}
                </span>
                <div className="flex-1 h-2 rounded-full bg-surface-container overflow-hidden">
                  {item.content}
                </div>
                <span className="font-label text-label-md text-on-surface w-10 text-right tabular-nums shrink-0">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

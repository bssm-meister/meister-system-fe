import type { Metadata } from "next";
import Link from "next/link";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { cn } from "@/lib/cn";
import { EvidenceWorkspace } from "./evidence-workspace";

export const metadata: Metadata = { title: "내 현황" };

const summaryCards: Array<{
  icon: string;
  className: string;
  text: string;
  role?: string;
  badgeTone: BadgeTone;
  title: string;
  className2?: string;
  caption: string;
  content: React.ReactNode;
  caption2: string;
  className3: string;
  className4: string;
  content2: React.ReactNode;
  className5: string;
}> = [
  {
    icon: "workspace_premium",
    className: "bg-success-container text-success",
    text: "인증 가능",
    role: "status",
    badgeTone: "success",
    title: "총 인증 점수",
    caption: "기준 650점 이상",
    content: <span className="font-headline text-headline-lg text-on-surface">714</span>,
    caption2: "/ 900점",
    className3: "font-body text-body-md text-on-surface-variant",
    className4: "items-baseline gap-gutter-xs tabular-nums whitespace-nowrap min-w-0",
    content2: (
      <span className="font-label text-label-md text-success tabular-nums whitespace-nowrap">
        79.3% 달성
      </span>
    ),
    className5: "flex flex-wrap items-baseline justify-between gap-x-gutter-sm gap-y-gutter-xs",
  },
  {
    icon: "volunteer_activism",
    className: "bg-info-container text-info",
    text: "진행중",
    badgeTone: "info",
    title: "봉사시간",
    caption: "졸업 권장 85h",
    content: (
      <div className="flex items-baseline gap-gutter-xs whitespace-nowrap min-w-0">
        <span className="font-headline text-headline-lg text-on-surface">62</span>
        <span className="font-body text-body-md text-on-surface-variant">/ 85h</span>
      </div>
    ),
    caption2: "72.9%",
    className3: "font-label text-label-md text-primary tabular-nums whitespace-nowrap",
    className4:
      "flex-wrap items-baseline justify-between gap-x-gutter-sm gap-y-gutter-xs tabular-nums",
    content2: (
      <div
        className="w-full h-2 rounded-full bg-surface-container overflow-hidden"
        role="progressbar"
        aria-valuenow={62}
        aria-valuemin={0}
        aria-valuemax={85}
        aria-label="봉사시간 달성률"
      >
        <div className="h-full bg-primary rounded-full" style={{ width: "72.9%" }} />
      </div>
    ),
    className5: "flex flex-col gap-gutter-xs",
  },
  {
    icon: "stars",
    className: "bg-primary-soft text-primary",
    text: "양호",
    badgeTone: "success",
    title: "상벌점 현황",
    className2: "whitespace-nowrap",
    caption: "누계 · 순수 +6점",
    content: <span className="font-label text-label-md text-success">상점</span>,
    caption2: "+8",
    className3: "font-title text-title-lg text-success tabular-nums",
    className4:
      "bg-surface-container-low rounded-md px-gutter-sm py-gutter-xs items-center justify-between gap-gutter-xs whitespace-nowrap min-w-0",
    content2: (
      <div className="bg-surface-container-low rounded-md px-gutter-sm py-gutter-xs flex items-center justify-between gap-gutter-xs whitespace-nowrap min-w-0">
        <span className="font-label text-label-md text-error">벌점</span>
        <span className="font-title text-title-lg text-error tabular-nums">−2</span>
      </div>
    ),
    className5: "grid grid-cols-2 gap-gutter-xs",
  },
];

const areas: Array<{ caption: string; title: string; content: React.ReactNode; caption2: string }> =
  [
    {
      caption: "전공·직무",
      title: "195 / 250점",
      content: <div className="h-full bg-primary rounded-full" style={{ width: "78%" }} />,
      caption2: "자격증 2 · 해커톤 1",
    },
    {
      caption: "외국어",
      title: "130 / 150점",
      content: <div className="h-full bg-serenity rounded-full" style={{ width: "86.7%" }} />,
      caption2: "TOEIC 780점 달성",
    },
    {
      caption: "인성·봉사",
      title: "145 / 200점",
      content: <div className="h-full bg-primary rounded-full" style={{ width: "72.5%" }} />,
      caption2: "봉사 62h 반영",
    },
    {
      caption: "독서·인문",
      title: "124 / 150점",
      content: <div className="h-full bg-serenity rounded-full" style={{ width: "82.7%" }} />,
      caption2: "독서기록 8편 인정",
    },
    {
      caption: "기초학력",
      title: "120 / 150점",
      content: <div className="h-full bg-primary rounded-full" style={{ width: "80%" }} />,
      caption2: "교과 성취도 우수",
    },
  ];

export default function StudentDashboardPage() {
  return (
    <div className="flex-1 flex min-w-0">
      <EvidenceWorkspace>
        <div className="flex flex-col gap-gutter-sm">
          <nav
            aria-label="경로"
            className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant"
          >
            <span>학생</span>
            <span aria-hidden="true">›</span>
            <span className="text-on-surface">내 현황</span>
          </nav>
          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex flex-wrap items-center gap-gutter-md">
              <h1 className="font-headline text-headline-lg text-on-surface">
                2026 마이스터 역량인증 현황
              </h1>
              <SegmentedTabs
                label="현황 보기 전환"
                items={[
                  { label: "전체 요약" },
                  { label: "증빙 제출 현황" },
                  { label: "봉사·상벌점" },
                ]}
              />
            </div>
            <Link
              href="#certification-areas"
              className={buttonClass({
                variant: "secondary",
                size: "compact",
                className: "gap-gutter-xs",
              })}
            >
              <Icon name="menu_book" className="text-[18px] text-primary" />
              인증 기준표
            </Link>
          </div>
        </div>
        <section
          aria-label="핵심 인증 지표"
          className="grid grid-cols-3 gap-gutter-md items-stretch"
        >
          {summaryCards.map((item) => (
            <article
              key={item.icon}
              className="h-full bg-surface-container-lowest rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-sm"
            >
              <div className="flex flex-col gap-gutter-sm">
                <header className="flex items-center justify-between gap-gutter-xs">
                  <div
                    className={cn(
                      "w-8 h-8 rounded-md flex items-center justify-center shrink-0",
                      item.className,
                    )}
                  >
                    <Icon name={item.icon} className="text-[18px]" />
                  </div>
                  <Badge
                    tone={item.badgeTone}
                    role={item.role}
                    className="shrink-0 whitespace-nowrap"
                  >
                    {item.text}
                  </Badge>
                </header>
                <div>
                  <h2 className={cn("font-title text-title-md text-on-surface", item.className2)}>
                    {item.title}
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant">{item.caption}</p>
                </div>
              </div>
              <div className={cn("pt-gutter-xs", item.className5)}>
                <div className={cn("flex", item.className4)}>
                  {item.content}
                  <span className={item.className3}>{item.caption2}</span>
                </div>
                {item.content2}
              </div>
            </article>
          ))}
        </section>
        <section
          id="certification-areas"
          aria-label="5개 공식 인증 영역"
          className="scroll-mt-gutter-lg flex flex-col gap-gutter-sm"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-md text-on-surface">5개 영역별 인증 점수</h2>
            <span className="font-body text-body-md text-on-surface-variant tabular-nums">
              합계 714 / 900점
            </span>
          </div>
          <div className="grid grid-cols-5 gap-gutter-sm items-stretch">
            {areas.map((item) => (
              <article
                key={item.caption}
                className="h-full bg-surface-container-lowest rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-sm"
              >
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface-variant">
                    {item.caption}
                  </span>
                  <span className="font-title text-title-lg text-on-surface tabular-nums">
                    {item.title}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-surface-container overflow-hidden">
                  {item.content}
                </div>
                <p className="font-body text-body-sm text-on-surface-variant">{item.caption2}</p>
              </article>
            ))}
          </div>
        </section>
      </EvidenceWorkspace>
    </div>
  );
}

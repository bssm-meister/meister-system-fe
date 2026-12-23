import type { Metadata } from "next";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "학생 상세" };

const columns: Array<{ caption: string; className?: string }> = [
  { caption: "영역" },
  { caption: "1학년", className: "text-right" },
  { caption: "2학년", className: "text-right" },
  { caption: "3학년", className: "text-right" },
  { caption: "누적", className: "text-right" },
  { caption: "3년 만점", className: "text-right" },
];

const rows: Array<{
  area: React.ReactNode;
  grade1: string;
  grade2: string;
  grade2Class: string;
  total: string;
  totalClass: string;
  threeYearMax: string;
  className?: string;
}> = [
  {
    area: <span className="font-title text-title-md text-on-surface">직업기초능력</span>,
    grade1: "82",
    grade2: "76",
    grade2Class: "text-on-surface",
    total: "158",
    totalClass: "text-on-surface",
    threeYearMax: "180",
  },
  {
    area: <span className="font-title text-title-md text-on-surface">전문기술역량</span>,
    grade1: "252",
    grade2: "248",
    grade2Class: "text-on-surface",
    total: "500",
    totalClass: "text-on-surface",
    threeYearMax: "540",
  },
  {
    area: <span className="font-title text-title-md text-on-surface">인성/직업의식</span>,
    grade1: "142",
    grade2: "150",
    grade2Class: "text-on-surface",
    total: "292",
    totalClass: "text-on-surface",
    threeYearMax: "360",
  },
  {
    area: <span className="font-title text-title-md text-on-surface">인문학적 소양</span>,
    grade1: "160",
    grade2: "168",
    grade2Class: "text-on-surface",
    total: "328",
    totalClass: "text-on-surface",
    threeYearMax: "360",
  },
  {
    area: (
      <div className="flex items-center gap-gutter-xs">
        <span className="font-title text-title-md text-on-surface">외국어 능력</span>
        <span className="inline-flex items-center px-1.5 py-0.5 rounded-sm bg-warning-container text-on-warning-container font-label text-label-md">
          미달
        </span>
      </div>
    ),
    grade1: "98",
    grade2: "72",
    grade2Class: "text-warning",
    total: "170",
    totalClass: "text-warning",
    threeYearMax: "360",
    className: "bg-warning-container/20",
  },
];

const stats = [
  {
    title: "봉사",
    icon: "volunteer_activism",
    className: "bg-serenity/30 text-on-serenity",
    title2: "62 / 85h",
    className2: "text-on-surface",
  },
  {
    title: "상점",
    icon: "add_circle",
    className: "bg-primary-soft text-primary",
    title2: "+9",
    className2: "text-primary",
  },
  {
    title: "벌점",
    icon: "remove_circle",
    className: "bg-error-container text-error",
    title2: "−8",
    className2: "text-error",
  },
  {
    title: "누적 벌점",
    icon: "shield",
    className: "bg-surface-container text-on-surface-variant",
    title2: "8 점",
    className2: "text-on-surface",
  },
];

const timeline: Array<{
  icon: string;
  className: string;
  content: React.ReactNode;
  caption: string;
  text: string;
  badgeTone: BadgeTone;
}> = [
  {
    icon: "description",
    className: "bg-info-container text-info",
    content: <span className="font-title text-title-md text-on-surface">TOEIC 성적표</span>,
    caption: "2026.11.20 · 외국어 능력 / 공인 어학",
    text: "제출완료",
    badgeTone: "info",
  },
  {
    icon: "gavel",
    className: "bg-error-container text-error",
    content: (
      <div className="flex items-center gap-gutter-sm">
        <span className="font-title text-title-md text-on-surface">기숙사 점호 불참</span>
        <span className="font-title text-title-md text-error tabular-nums">−3</span>
      </div>
    ),
    caption: "2026.11.19 · 생활규정 · 박지훈 (일반교사)",
    text: "벌점",
    badgeTone: "error",
  },
  {
    icon: "volunteer_activism",
    className: "bg-warning-container text-warning",
    content: (
      <div className="flex items-center gap-gutter-sm">
        <span className="font-title text-title-md text-on-surface">복지관 급식 지원</span>
        <span className="font-title text-title-md text-on-surface-variant tabular-nums">4h</span>
      </div>
    ),
    caption: "2026.11.16 · 교외 봉사 · 부산진구노인복지관",
    text: "대기",
    badgeTone: "warning",
  },
  {
    icon: "menu_book",
    className: "bg-warning-container text-warning",
    content: <span className="font-title text-title-md text-on-surface">3분기 독서 기록</span>,
    caption: "2026.11.08 · 인문학적 소양 / 독서",
    text: "재제출요청",
    badgeTone: "error",
  },
];

export default function StudentDetailPage() {
  return (
    <main className="flex-1 min-w-0 p-gutter-lg flex flex-col gap-gutter-lg">
      <div className="flex flex-col gap-gutter-sm">
        <nav
          aria-label="경로"
          className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant"
        >
          <span>교사</span>
          <span aria-hidden="true">›</span>
          <span>담당 학생</span>
          <span aria-hidden="true">›</span>
          <span className="text-on-surface">김민준</span>
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <div className="w-12 h-12 rounded-full bg-serenity/40 text-on-serenity flex items-center justify-center font-headline text-headline-md shrink-0">
              김
            </div>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <h1 className="font-headline text-headline-lg text-on-surface tabular-nums">
                김민준 2107
              </h1>
              <Badge tone="warning">보완 필요</Badge>
            </div>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <Button
              variant="secondary"
              size="compact"
              dialog="points-grant"
              className="gap-gutter-xs"
            >
              <Icon name="stars" className="text-[18px] text-primary" />
              상벌점 부여
            </Button>
            <Button variant="primary" size="md" dialog="record-register" className="gap-gutter-xs">
              <Icon name="add" className="text-[18px]" />
              실적 직접 등록
            </Button>
          </div>
        </div>
      </div>
      <section
        aria-label="3년 누적 · 졸업 최종 인증 미리보기"
        className="bg-surface-container-lowest rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
      >
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <h2 className="font-headline text-headline-md text-on-surface">
            3년 누적 · 졸업 최종 인증 미리보기
          </h2>
          <span className="font-label text-label-md text-on-surface-variant tabular-nums">
            누적 총점 1,448 / 1,800
          </span>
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
                <tr key={item.grade1} className={item.className}>
                  <td className="px-gutter-md py-gutter-sm whitespace-nowrap">{item.area}</td>
                  <td className="px-gutter-md py-gutter-sm text-right whitespace-nowrap">
                    <span className="font-body text-body-md text-on-surface-variant tabular-nums">
                      {item.grade1}
                    </span>
                  </td>
                  <td className="px-gutter-md py-gutter-sm text-right whitespace-nowrap">
                    <span className={cn("font-body text-body-md tabular-nums", item.grade2Class)}>
                      {item.grade2}
                    </span>
                  </td>
                  <td className="px-gutter-md py-gutter-sm text-right whitespace-nowrap">
                    <span className="font-body text-body-md text-on-surface-variant tabular-nums">
                      —
                    </span>
                  </td>
                  <td className="px-gutter-md py-gutter-sm text-right whitespace-nowrap">
                    <span className={cn("font-title text-title-md tabular-nums", item.totalClass)}>
                      {item.total}
                    </span>
                  </td>
                  <td className="px-gutter-md py-gutter-sm text-right whitespace-nowrap">
                    <span className="font-body text-body-md text-on-surface-variant tabular-nums">
                      {item.threeYearMax}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section
        aria-label="봉사 및 상벌점 요약"
        className="grid grid-cols-4 gap-gutter-md items-stretch"
      >
        {stats.map((item) => (
          <article
            key={item.title}
            className="h-full bg-surface-container-lowest rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-sm"
          >
            <div className="flex items-center justify-between gap-gutter-xs">
              <span className="font-title text-title-md text-on-surface-variant">{item.title}</span>
              <div
                className={cn(
                  "w-8 h-8 rounded-md flex items-center justify-center shrink-0",
                  item.className,
                )}
              >
                <Icon name={item.icon} className="text-[18px]" />
              </div>
            </div>
            <div
              className={cn(
                "font-headline text-headline-lg tabular-nums whitespace-nowrap",
                item.className2,
              )}
            >
              {item.title2}
            </div>
          </article>
        ))}
      </section>
      <section
        aria-label="증빙·상벌점·봉사 이력"
        className="bg-surface-container-lowest rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
      >
        <div className="flex items-center justify-between gap-gutter-sm">
          <h2 className="font-headline text-headline-md text-on-surface">증빙·상벌점·봉사</h2>
          <span className="font-label text-label-md text-on-surface-variant">최근 활동 4건</span>
        </div>
        <ul className="divide-y divide-outline-variant/30">
          {timeline.map((item) => (
            <li
              key={item.icon}
              className="py-gutter-sm flex items-center justify-between gap-gutter-md"
            >
              <div className="flex items-center gap-gutter-md min-w-0">
                <div
                  className={cn(
                    "w-9 h-9 rounded-md flex items-center justify-center shrink-0",
                    item.className,
                  )}
                >
                  <Icon name={item.icon} className="text-[18px]" />
                </div>
                <div className="min-w-0 flex flex-col gap-0.5">
                  {item.content}
                  <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                    {item.caption}
                  </span>
                </div>
              </div>
              <Badge tone={item.badgeTone} className="whitespace-nowrap">
                {item.text}
              </Badge>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

import type { Metadata } from "next";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageMain, PageTitle, SidePanel, SplitPage } from "@/components/shell/page-layout";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { ListCard } from "@/components/ui/list-card";
import { StatCard, StatTile, type Stat } from "@/components/ui/stat-card";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "상벌점" };

const stats: Stat[] = [
  {
    title: "상점",
    icon: "add_circle",
    iconClass: "bg-primary-soft text-primary",
    value: "+9",
    valueClass: "text-primary",
  },
  {
    title: "벌점",
    icon: "remove_circle",
    iconClass: "bg-error-container text-error",
    value: "−8",
    valueClass: "text-error",
  },
  {
    title: "상벌점 합산",
    icon: "balance",
    iconClass: "bg-serenity/30 text-on-serenity dark:text-serenity",
    value: "+1",
  },
  {
    title: "누적 벌점",
    icon: "warning",
    iconClass: "bg-warning-container text-warning",
    value: "8",
    unit: "점",
  },
];

const columns: Array<{ caption: string; className?: string }> = [
  { caption: "발생일", className: "whitespace-nowrap" },
  { caption: "구분", className: "whitespace-nowrap" },
  { caption: "생활규정 항목" },
  { caption: "점수", className: "text-right whitespace-nowrap" },
  { caption: "부여 교사", className: "whitespace-nowrap" },
];

const rows: Array<{
  date: string;
  kind: string;
  kindTone: BadgeTone;
  item: string;
  score: string;
  scoreClass: string;
  grantedBy: string;
}> = [
  {
    date: "2026.11.19",
    kind: "벌점",
    kindTone: "error",
    item: "기숙사 점호 불참",
    score: "−3",
    scoreClass: "text-error",
    grantedBy: "박지훈 (일반교사)",
  },
  {
    date: "2026.10.22",
    kind: "상점",
    kindTone: "primary",
    item: "학급 환경 정리 우수",
    score: "+3",
    scoreClass: "text-primary",
    grantedBy: "이서연 (정담임)",
  },
  {
    date: "2026.10.08",
    kind: "벌점",
    kindTone: "error",
    item: "수업 중 휴대전화 사용",
    score: "−5",
    scoreClass: "text-error",
    grantedBy: "최유나 (일반교사)",
  },
  {
    date: "2026.09.15",
    kind: "상점",
    kindTone: "primary",
    item: "교내 대회 운영 지원",
    score: "+6",
    scoreClass: "text-primary",
    grantedBy: "김도현 (일반교사)",
  },
];

const rules = [
  { item: "교내 대회 운영 지원", points: 6 },
  { item: "학급 환경 정리 우수", points: 3 },
  { item: "방과후 자율학습 모범", points: 2 },
  { item: "수업 중 휴대전화 사용", points: -5 },
  { item: "무단 지각 · 외출", points: -5 },
  { item: "기숙사 점호 불참", points: -3 },
  { item: "복장 · 단정 규정 미준수", points: -2 },
];

const tileClasses = ["bg-primary-soft/60", "bg-error-container/60", "bg-surface-container-low"];

export default function StudentPointsPage() {
  return (
    <SplitPage>
      <PageMain>
        <div className="flex flex-col gap-gutter-sm">
          <Breadcrumb items={["학생", "상벌점"]} />
          <PageTitle>내 상벌점 내역</PageTitle>
        </div>
        <section
          aria-label="상벌점 요약 지표"
          className="grid grid-cols-4 gap-gutter-md items-stretch max-lg:hidden"
        >
          {stats.map((stat) => (
            <StatCard key={stat.title} {...stat} />
          ))}
        </section>
        <Card aria-label="벌점 알림 기준 안내" className="gap-gutter-sm lg:py-gutter-md!">
          <div className="grid grid-cols-3 gap-gutter-sm lg:hidden">
            {stats.slice(0, 3).map((stat, index) => (
              <StatTile
                key={stat.title}
                label={stat.title}
                value={stat.value}
                valueClass={stat.valueClass}
                size="lg"
                className={tileClasses[index]}
              />
            ))}
          </div>
          <dl className="divide-y divide-outline-variant/40 max-lg:pt-gutter-xs">
            <div className="py-gutter-xs lg:pt-0 lg:pb-gutter-sm flex items-center justify-between gap-gutter-sm">
              <dt className="font-label text-label-md text-on-surface-variant">알림 기준</dt>
              <dd className="font-body text-body-sm lg:text-body-md text-on-surface tabular-nums">
                10점 · 20점 정담임·부담임
              </dd>
            </div>
            <div className="pt-gutter-xs lg:pt-gutter-sm flex items-center justify-between gap-gutter-sm">
              <dt className="font-label text-label-md text-on-surface-variant">
                다음 단계까지<span className="lg:hidden"> (누적 벌점 8점)</span>
              </dt>
              <dd className="font-label text-label-lg lg:font-title lg:text-title-md text-warning tabular-nums">
                2점
              </dd>
            </div>
          </dl>
        </Card>
        <section
          aria-label="부여 이력"
          className="lg:bg-surface-container-lowest lg:rounded-lg overflow-hidden flex flex-col max-lg:gap-gutter-sm"
        >
          <div className="lg:px-gutter-lg lg:py-gutter-md lg:border-b border-outline-variant/40 flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md lg:text-title-lg text-on-surface">부여 이력</h2>
            <span className="font-label text-label-md text-on-surface-variant tabular-nums">
              {rows.length}건
            </span>
          </div>
          <div className="flex flex-col gap-gutter-sm lg:hidden">
            {rows.map((item) => (
              <ListCard
                key={item.date}
                title={item.item}
                caption={`${item.date} · ${item.grantedBy}`}
                trailing={
                  <Badge tone={item.kindTone} size="sm" className="text-label-md! tabular-nums">
                    {item.kind} {item.score}
                  </Badge>
                }
              />
            ))}
          </div>
          <div className="max-lg:hidden">
            <table className="w-full border-collapse text-left">
              <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                <tr>
                  {columns.map((item) => (
                    <th
                      key={item.caption}
                      scope="col"
                      className={cn(
                        "px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant",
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
                  <tr
                    key={item.date}
                    className="hover:bg-surface-container-low/50 transition-colors duration-state-change"
                  >
                    <td className="px-gutter-md py-gutter-md font-body text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap">
                      {item.date}
                    </td>
                    <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                      <Badge tone={item.kindTone}>{item.kind}</Badge>
                    </td>
                    <td className="px-gutter-md py-gutter-md font-title text-title-md text-on-surface">
                      {item.item}
                    </td>
                    <td
                      className={cn(
                        "px-gutter-md py-gutter-md font-title text-title-md text-right tabular-nums whitespace-nowrap",
                        item.scoreClass,
                      )}
                    >
                      {item.score}
                    </td>
                    <td className="px-gutter-md py-gutter-md font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                      {item.grantedBy}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </PageMain>
      <SidePanel label="생활규정 주요 항목 패널" className="lg:w-[380px]">
        <div className="flex flex-col gap-gutter-sm lg:gap-gutter-lg">
          <div className="pb-gutter-xs lg:pb-gutter-md border-b border-outline-variant/40">
            <span className="font-label text-label-sm lg:text-label-md text-on-surface-variant">
              생활규정 기준
            </span>
            <h2 className="font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface lg:mt-0.5">
              생활규정 주요 항목
            </h2>
          </div>
          <ul className="divide-y divide-outline-variant/40">
            {rules.map(({ item, points }) => (
              <li
                key={item}
                className="py-gutter-xs lg:py-gutter-sm first:pt-0 last:pb-0 flex items-center justify-between gap-gutter-sm"
              >
                <span className="font-body text-body-md text-on-surface">{item}</span>
                <Badge
                  tone={points > 0 ? "primary" : "error"}
                  className="tabular-nums shrink-0 max-lg:py-0.5"
                >
                  {points > 0 ? `+${points}` : `−${-points}`}
                </Badge>
              </li>
            ))}
          </ul>
        </div>
        <div
          role="note"
          className="rounded-lg bg-info-container/60 p-gutter-md flex items-start gap-gutter-sm max-lg:hidden"
        >
          <Icon name="info" className="text-[18px] text-info mt-0.5 shrink-0" />
          <p className="font-body text-body-sm text-on-info-container text-pretty">
            벌점 상쇄는 없습니다. 상점은 상벌점 합산에 따로 반영됩니다.
          </p>
        </div>
      </SidePanel>
    </SplitPage>
  );
}

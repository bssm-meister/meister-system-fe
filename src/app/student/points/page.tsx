import type { Metadata } from "next";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "상벌점" };

const stats: Array<{
  title: string;
  icon: string;
  className: string;
  content: React.ReactNode;
  className2: string;
}> = [
  {
    title: "상점",
    icon: "add_circle",
    className: "bg-primary-soft text-primary",
    content: "+9",
    className2: "font-headline text-headline-lg text-primary",
  },
  {
    title: "벌점",
    icon: "remove_circle",
    className: "bg-error-container text-error",
    content: "−8",
    className2: "font-headline text-headline-lg text-error",
  },
  {
    title: "상벌점 합산",
    icon: "balance",
    className: "bg-serenity/30 text-on-serenity",
    content: "+1",
    className2: "font-headline text-headline-lg text-on-surface",
  },
  {
    title: "누적 벌점",
    icon: "warning",
    className: "bg-warning-container text-warning",
    content: (
      <>
        <span className="font-headline text-headline-lg text-on-surface">8</span>
        <span className="font-title text-title-md text-on-surface-variant">점</span>
      </>
    ),
    className2: "flex items-baseline gap-gutter-xs whitespace-nowrap",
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

const ruleCaps: Array<{ text: string; value: string; badgeTone: BadgeTone; className?: string }> = [
  { text: "교내 대회 운영 지원", value: "+6", badgeTone: "primary", className: "first:pt-0" },
  { text: "학급 환경 정리 우수", value: "+3", badgeTone: "primary" },
  { text: "방과후 자율학습 모범", value: "+2", badgeTone: "primary" },
  { text: "수업 중 휴대전화 사용", value: "−5", badgeTone: "error" },
  { text: "무단 지각 · 외출", value: "−5", badgeTone: "error" },
  { text: "기숙사 점호 불참", value: "−3", badgeTone: "error" },
  { text: "복장 · 단정 규정 미준수", value: "−2", badgeTone: "error", className: "last:pb-0" },
];

export default function StudentPointsPage() {
  return (
    <div className="flex-1 flex min-w-0">
      <main className="flex-1 min-w-0 p-gutter-lg flex flex-col gap-gutter-lg">
        <div className="flex flex-col gap-gutter-sm">
          <nav
            aria-label="경로"
            className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant"
          >
            <span>학생</span>
            <span aria-hidden="true">›</span>
            <span className="text-on-surface">상벌점</span>
          </nav>
          <h1 className="font-headline text-headline-lg text-on-surface">내 상벌점 내역</h1>
        </div>
        <section
          aria-label="상벌점 요약 지표"
          className="grid grid-cols-4 gap-gutter-md items-stretch"
        >
          {stats.map((item) => (
            <article
              key={item.title}
              className="h-full bg-surface-container-lowest rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-sm"
            >
              <div className="flex items-center justify-between gap-gutter-xs">
                <span className="font-title text-title-md text-on-surface-variant">
                  {item.title}
                </span>
                <div
                  className={cn(
                    "w-8 h-8 rounded-md flex items-center justify-center shrink-0",
                    item.className,
                  )}
                >
                  <Icon name={item.icon} className="text-[18px]" />
                </div>
              </div>
              <div className={cn("tabular-nums", item.className2)}>{item.content}</div>
            </article>
          ))}
        </section>
        <section
          aria-label="벌점 알림 기준 안내"
          className="bg-surface-container-lowest rounded-lg px-gutter-lg py-gutter-md"
        >
          <dl className="divide-y divide-outline-variant/40">
            <div className="py-gutter-sm first:pt-0 flex items-center justify-between gap-gutter-md">
              <dt className="font-label text-label-md text-on-surface-variant">알림 기준</dt>
              <dd className="font-body text-body-md text-on-surface tabular-nums">
                10점 · 20점 정담임·부담임
              </dd>
            </div>
            <div className="py-gutter-sm last:pb-0 flex items-center justify-between gap-gutter-md">
              <dt className="font-label text-label-md text-on-surface-variant">다음 단계까지</dt>
              <dd className="font-title text-title-md text-warning tabular-nums">2점</dd>
            </div>
          </dl>
        </section>
        <section
          aria-label="부여 이력"
          className="bg-surface-container-lowest rounded-lg overflow-hidden flex flex-col"
        >
          <div className="px-gutter-lg py-gutter-md border-b border-outline-variant/40 flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-lg text-on-surface">부여 이력</h2>
            <span className="font-label text-label-md text-on-surface-variant tabular-nums">
              4건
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
      </main>
      <aside
        aria-label="생활규정 주요 항목 패널"
        className="w-[380px] shrink-0 bg-surface-container-lowest border-l border-outline-variant/40 p-gutter-lg flex flex-col justify-between gap-gutter-lg"
      >
        <div className="flex flex-col gap-gutter-lg">
          <div className="pb-gutter-md border-b border-outline-variant/40">
            <span className="font-label text-label-md text-on-surface-variant">생활규정 기준</span>
            <h2 className="font-headline text-headline-md text-on-surface mt-0.5">
              생활규정 주요 항목
            </h2>
          </div>
          <ul className="divide-y divide-outline-variant/40">
            {ruleCaps.map((item) => (
              <li
                key={item.text}
                className={cn(
                  "py-gutter-sm flex items-center justify-between gap-gutter-sm",
                  item.className,
                )}
              >
                <span className="font-body text-body-md text-on-surface">{item.text}</span>
                <Badge tone={item.badgeTone} className="tabular-nums shrink-0">
                  {item.value}
                </Badge>
              </li>
            ))}
          </ul>
        </div>
        <div
          role="note"
          className="rounded-lg bg-info-container/60 p-gutter-md flex items-start gap-gutter-sm"
        >
          <Icon name="info" className="text-[18px] text-info mt-0.5 shrink-0" />
          <p className="font-body text-body-sm text-on-info-container text-pretty">
            벌점 상쇄는 없습니다. 상점은 상벌점 합산에 따로 반영됩니다.
          </p>
        </div>
      </aside>
    </div>
  );
}

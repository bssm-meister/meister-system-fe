import type { Metadata } from "next";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "AI 분석" };

const findings = [
  {
    icon: "analytics",
    iconClass: "text-[18px] text-primary mt-0.5 shrink-0",
    value: "인증 가능 71% · 2학년이 66%로 가장 낮습니다",
  },
  {
    icon: "translate",
    iconClass: "text-[18px] text-warning mt-0.5 shrink-0",
    value: "미달 사유의 절반 이상이 외국어 능력(31명)입니다",
  },
  {
    icon: "warning",
    iconClass: "text-[18px] text-error mt-0.5 shrink-0",
    value: "벌점 2단계(20점 이상) 학생 3명은 모두 기숙사 관련 규정에서 누적되었습니다.",
  },
];

const stats = [
  { caption: "전교생", title: "284명", className: "text-on-surface" },
  { caption: "인증 가능", title: "202명 (71%)", className: "text-primary" },
  { caption: "외국어 미달", title: "31명", className: "text-warning" },
  { caption: "2단계 벌점", title: "3명", className: "text-error" },
];

const columns: Array<{ caption: string; className?: string }> = [
  { caption: "학생·영역" },
  { caption: "유형" },
  { caption: "위험도", className: "text-right" },
];

const rows: Array<{ student: string; type: string; risk: string; riskTone: BadgeTone }> = [
  { student: "오태민·전문기술역량", type: "만점 초과", risk: "HIGH", riskTone: "error" },
  { student: "정하람·봉사시간", type: "일일 상한 초과", risk: "HIGH", riskTone: "error" },
  { student: "한소희·외국어 능력", type: "점수 급변", risk: "MEDIUM", riskTone: "warning" },
  { student: "이도윤·인문학적 소양", type: "중복 증빙 의심", risk: "LOW", riskTone: "neutral" },
];

export default function AdminAiPage() {
  return (
    <main className="flex-1 min-w-0 p-gutter-lg flex flex-col gap-gutter-lg">
      <div className="flex flex-col gap-gutter-sm">
        <nav
          aria-label="경로"
          className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant"
        >
          <span>관리자</span>
          <span aria-hidden="true">›</span>
          <span className="text-on-surface">AI 분석</span>
        </nav>
        <div className="flex flex-wrap items-center gap-gutter-md">
          <h1 className="font-headline text-headline-lg text-on-surface">AI 분석</h1>
          <SegmentedTabs
            label="AI 분석 보기"
            size="lg"
            items={[{ label: "학년도 요약 리포트" }, { label: "이상치 감사" }]}
          />
        </div>
      </div>
      <section
        aria-label="학년도 요약 리포트"
        className="bg-surface-container-lowest rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
      >
        <div className="flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <div className="w-8 h-8 rounded-md bg-serenity/30 text-on-serenity flex items-center justify-center shrink-0">
              <Icon name="smart_toy" className="text-[18px]" />
            </div>
            <h2 className="font-headline text-headline-md text-on-surface">학년도 요약 리포트</h2>
          </div>
          <span className="font-label text-label-md text-on-surface-variant tabular-nums">
            2026.11.25 기준
          </span>
        </div>
        <ul className="flex flex-col gap-gutter-sm">
          {findings.map((item) => (
            <li
              key={item.icon}
              className="rounded-md bg-surface-container-low px-gutter-md py-gutter-sm flex items-start gap-gutter-sm"
            >
              <Icon name={item.icon} className={item.iconClass} />
              <p className="font-body text-body-md text-on-surface tabular-nums text-pretty">
                {item.value}
              </p>
            </li>
          ))}
        </ul>
        <div className="pt-gutter-sm border-t border-outline-variant/40 flex flex-col gap-gutter-sm">
          <span className="font-label text-label-md text-on-surface-variant">근거 데이터</span>
          <div className="grid grid-cols-4 gap-gutter-md">
            {stats.map((item) => (
              <div
                key={item.caption}
                className="bg-surface-container-low rounded-md p-gutter-md flex flex-col gap-1"
              >
                <span className="font-label text-label-md text-on-surface-variant">
                  {item.caption}
                </span>
                <span className={cn("font-title text-title-lg tabular-nums", item.className)}>
                  {item.title}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section aria-label="이상치 감사 목록" className="flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between gap-gutter-sm">
          <h2 className="font-headline text-headline-md text-on-surface">이상치 감사</h2>
          <span className="font-label text-label-md text-on-surface-variant tabular-nums">
            탐지 4건
          </span>
        </div>
        <div className="bg-surface-container-lowest rounded-lg overflow-hidden">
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
                <tr
                  key={item.student}
                  className="hover:bg-surface-container-low/40 transition-colors duration-state-change"
                >
                  <td className="px-gutter-md py-gutter-sm whitespace-nowrap">
                    <span className="font-title text-title-md text-on-surface">{item.student}</span>
                  </td>
                  <td className="px-gutter-md py-gutter-sm whitespace-nowrap">
                    <span className="font-body text-body-md text-on-surface">{item.type}</span>
                  </td>
                  <td className="px-gutter-md py-gutter-sm text-right whitespace-nowrap">
                    <Badge tone={item.riskTone}>{item.risk}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

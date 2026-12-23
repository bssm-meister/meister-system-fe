"use client";

import { useRef } from "react";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageTitle } from "@/components/shell/page-layout";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { ListCard } from "@/components/ui/list-card";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { cn } from "@/lib/cn";

const findings = [
  {
    icon: "analytics",
    iconClass: "text-primary",
    text: "인증 가능 71% · 2학년이 66%로 가장 낮습니다",
  },
  {
    icon: "translate",
    iconClass: "text-warning",
    text: "미달 사유의 절반 이상이 외국어 능력(31명)입니다",
  },
  {
    icon: "warning",
    iconClass: "text-error",
    text: "벌점 2단계(20점 이상) 학생 3명은 모두 기숙사 관련 규정에서 누적되었습니다.",
  },
];

const evidence = [
  { label: "전교생", value: "284명", className: "text-on-surface" },
  { label: "인증 가능", value: "202명 (71%)", className: "text-primary" },
  { label: "외국어 미달", value: "31명", className: "text-warning" },
  { label: "2단계 벌점", value: "3명", className: "text-error" },
];

const anomalies: Array<{ target: string; type: string; risk: string; tone: BadgeTone }> = [
  { target: "오태민·전문기술역량", type: "만점 초과", risk: "HIGH", tone: "error" },
  { target: "정하람·봉사시간", type: "일일 상한 초과", risk: "HIGH", tone: "error" },
  { target: "한소희·외국어 능력", type: "점수 급변", risk: "MEDIUM", tone: "warning" },
  { target: "이도윤·인문학적 소양", type: "중복 증빙 의심", risk: "LOW", tone: "neutral" },
];

const cellClass = "px-gutter-md py-gutter-sm whitespace-nowrap";

/** 두 구역이 한 화면에 있어, 탭은 해당 구역으로 화면을 옮긴다. */
export function AiAnalysis() {
  const reportRef = useRef<HTMLElement>(null);
  const anomalyRef = useRef<HTMLElement>(null);

  function showSection(index: number) {
    const section = index === 0 ? reportRef.current : anomalyRef.current;
    section?.scrollIntoView({ block: "start" });
  }

  return (
    <>
      <div className="flex flex-col gap-gutter-sm">
        <Breadcrumb items={["관리자", "AI 분석"]} />
        <div className="flex flex-wrap items-center gap-gutter-sm lg:gap-gutter-md">
          <PageTitle>AI 분석</PageTitle>
          <SegmentedTabs
            label="AI 분석 보기"
            size="lg"
            mobile="chips-primary"
            items={[{ label: "학년도 요약 리포트" }, { label: "이상치 감사" }]}
            onChange={showSection}
          />
        </div>
      </div>
      <Card
        ref={reportRef}
        aria-label="학년도 요약 리포트"
        className="gap-gutter-sm lg:gap-gutter-md scroll-mt-[88px]"
      >
        <div className="flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-xs lg:gap-gutter-sm min-w-0">
            <div className="lg:w-8 lg:h-8 rounded-md lg:bg-serenity/30 text-primary lg:text-on-serenity lg:dark:text-serenity flex items-center justify-center shrink-0">
              <Icon name="smart_toy" className="text-[18px]" />
            </div>
            <h2 className="font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface truncate">
              학년도 요약 리포트
            </h2>
          </div>
          <span className="font-label text-label-md text-on-surface-variant tabular-nums shrink-0">
            2026.11.25<span className="max-lg:sr-only"> 기준</span>
          </span>
        </div>
        <ul className="flex flex-col gap-gutter-xs lg:gap-gutter-sm">
          {findings.map(({ icon, iconClass, text }) => (
            <li
              key={icon}
              className="rounded-sm lg:rounded-md bg-surface-container-low px-gutter-sm lg:px-gutter-md py-gutter-sm flex items-start gap-gutter-sm"
            >
              <Icon name={icon} className={cn("text-[18px] mt-0.5 shrink-0", iconClass)} />
              <p className="font-body text-body-md text-on-surface lg:tabular-nums text-pretty">
                {text}
              </p>
            </li>
          ))}
        </ul>
        <div className="pt-gutter-xs lg:pt-gutter-sm lg:border-t border-outline-variant/40 flex flex-col gap-gutter-sm">
          <h3 className="font-label text-label-md text-on-surface-variant max-lg:sr-only">
            근거 데이터
          </h3>
          <dl className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-xs lg:gap-gutter-md">
            {evidence.map(({ label, value, className }) => (
              <div
                key={label}
                className="bg-surface-container-low rounded-sm lg:rounded-md p-gutter-sm lg:p-gutter-md flex flex-col gap-0.5 lg:gap-1"
              >
                <dt className="font-label text-label-md text-on-surface-variant">{label}</dt>
                <dd
                  className={cn(
                    "font-title text-title-md lg:text-title-lg tabular-nums",
                    className,
                  )}
                >
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </Card>
      <section
        ref={anomalyRef}
        aria-label="이상치 감사 목록"
        className="flex flex-col gap-gutter-sm scroll-mt-[88px]"
      >
        <div className="flex items-center justify-between gap-gutter-sm">
          <h2 className="font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface">
            이상치 감사
          </h2>
          <span className="font-label text-label-md text-on-surface-variant tabular-nums">
            탐지 {anomalies.length}건
          </span>
        </div>
        <div className="flex flex-col gap-gutter-sm lg:hidden">
          {anomalies.map(({ target, type, risk, tone }) => (
            <ListCard
              key={target}
              dense
              title={target.replace("·", " · ")}
              caption={type}
              trailing={
                <Badge tone={tone} size="sm">
                  {risk}
                </Badge>
              }
            />
          ))}
        </div>
        <div className="bg-surface-container-lowest rounded-lg overflow-hidden max-lg:hidden">
          <table className="w-full border-collapse text-left">
            <thead className="bg-surface-container-low/50 border-b border-outline-variant/40 font-label text-label-md text-on-surface-variant">
              <tr>
                <th scope="col" className={cn(cellClass, "font-medium")}>
                  학생·영역
                </th>
                <th scope="col" className={cn(cellClass, "font-medium")}>
                  유형
                </th>
                <th scope="col" className={cn(cellClass, "font-medium text-right")}>
                  위험도
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {anomalies.map(({ target, type, risk, tone }) => (
                <tr
                  key={target}
                  className="hover:bg-surface-container-low/40 transition-colors duration-state-change"
                >
                  <td className={cn(cellClass, "font-title text-title-md text-on-surface")}>
                    {target}
                  </td>
                  <td className={cn(cellClass, "font-body text-body-md text-on-surface")}>
                    {type}
                  </td>
                  <td className={cn(cellClass, "text-right")}>
                    <Badge tone={tone}>{risk}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { DialogButton } from "@/components/dialogs/dialog-button";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageTitle, SplitPage } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ProgressBar } from "@/components/ui/progress-bar";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { cn } from "@/lib/cn";
import { areas, certificate } from "./certification";
import { EvidenceWorkspace } from "./evidence-workspace";
import { MobileDashboard } from "./mobile-dashboard";

export const metadata: Metadata = { title: "내 현황" };

export default function StudentDashboardPage() {
  return (
    <SplitPage className="max-lg:bg-surface-container-low max-lg:-mb-24 max-lg:pb-24">
      <EvidenceWorkspace>
        <MobileDashboard />
        <div className="flex flex-col gap-gutter-sm max-lg:hidden">
          <Breadcrumb items={["학생", "내 현황"]} />
          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex flex-wrap items-center gap-gutter-md">
              <PageTitle>2026 마이스터 역량인증 현황</PageTitle>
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
          className="grid grid-cols-3 gap-gutter-md items-stretch max-lg:hidden"
        >
          <SummaryCard
            icon="workspace_premium"
            iconClass="bg-success-container text-success"
            title="총 인증 점수"
            caption="기준 650점 이상"
            badge={
              <Badge tone="success" role="status" className="shrink-0 whitespace-nowrap">
                인증 가능
              </Badge>
            }
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-gutter-sm gap-y-gutter-xs tabular-nums whitespace-nowrap">
              <span className="flex items-baseline gap-gutter-xs">
                <span className="font-headline text-headline-lg text-on-surface">714</span>
                <span className="font-body text-body-md text-on-surface-variant">/ 900점</span>
              </span>
              <span className="font-label text-label-md text-success">79.3% 달성</span>
            </div>
          </SummaryCard>
          <SummaryCard
            icon="volunteer_activism"
            iconClass="bg-info-container text-info"
            title="봉사시간"
            caption="졸업 권장 85h"
            badge={
              <Badge tone="info" className="shrink-0 whitespace-nowrap">
                진행중
              </Badge>
            }
          >
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex flex-wrap items-baseline justify-between gap-x-gutter-sm gap-y-gutter-xs tabular-nums whitespace-nowrap">
                <span className="flex items-baseline gap-gutter-xs">
                  <span className="font-headline text-headline-lg text-on-surface">62</span>
                  <span className="font-body text-body-md text-on-surface-variant">/ 85h</span>
                </span>
                <span className="font-label text-label-md text-primary">72.9%</span>
              </div>
              <ProgressBar value={62} max={85} size="md" label="봉사시간 달성률" />
            </div>
          </SummaryCard>
          <SummaryCard
            icon="stars"
            iconClass="bg-primary-soft text-primary"
            title="상벌점 현황"
            caption="누계 · 순수 +6점"
            badge={
              <Badge tone="success" className="shrink-0 whitespace-nowrap">
                양호
              </Badge>
            }
          >
            <dl className="grid grid-cols-2 gap-gutter-xs">
              <PointsCell label="상점" value="+8" className="text-success" />
              <PointsCell label="벌점" value="−2" className="text-error" />
            </dl>
          </SummaryCard>
        </section>
        <section
          id="certification-areas"
          aria-label="5개 공식 인증 영역"
          className="scroll-mt-gutter-lg flex flex-col gap-gutter-sm max-lg:hidden"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-md text-on-surface">5개 영역별 인증 점수</h2>
            <div className="flex items-center gap-gutter-md">
              <DialogButton
                dialog="certificate-print"
                dialogData={certificate}
                className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-primary hover:underline"
              >
                <Icon name="print" className="text-[18px]" />
                인증서 인쇄
              </DialogButton>
              <span className="font-body text-body-md text-on-surface-variant tabular-nums">
                합계 714 / 900점
              </span>
            </div>
          </div>
          <div className="grid grid-cols-5 gap-gutter-sm items-stretch">
            {areas.map((area) => (
              <article
                key={area.name}
                className="h-full bg-surface-container-lowest rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-sm"
              >
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface-variant">
                    {area.name}
                  </span>
                  <span className="font-title text-title-lg text-on-surface tabular-nums">
                    {area.score} / {area.max}점
                  </span>
                </div>
                <ProgressBar value={area.score} max={area.max} barClassName={area.barClass} />
                <p className="font-body text-body-sm text-on-surface-variant">{area.note}</p>
              </article>
            ))}
          </div>
        </section>
      </EvidenceWorkspace>
    </SplitPage>
  );
}

function SummaryCard({
  icon,
  iconClass,
  title,
  caption,
  badge,
  children,
}: {
  icon: string;
  iconClass: string;
  title: string;
  caption: string;
  badge: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <article className="h-full bg-surface-container-lowest rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-sm">
      <div className="flex flex-col gap-gutter-sm">
        <header className="flex items-center justify-between gap-gutter-xs">
          <div
            className={cn(
              "w-8 h-8 rounded-md flex items-center justify-center shrink-0",
              iconClass,
            )}
          >
            <Icon name={icon} className="text-[18px]" />
          </div>
          {badge}
        </header>
        <div>
          <h2 className="font-title text-title-md text-on-surface">{title}</h2>
          <p className="font-body text-body-sm text-on-surface-variant">{caption}</p>
        </div>
      </div>
      <div className="pt-gutter-xs">{children}</div>
    </article>
  );
}

function PointsCell({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className: string;
}) {
  return (
    <div
      className={cn(
        "bg-surface-container-low rounded-md px-gutter-sm py-gutter-xs flex items-center justify-between gap-gutter-xs whitespace-nowrap min-w-0",
        className,
      )}
    >
      <dt className="font-label text-label-md">{label}</dt>
      <dd className="font-title text-title-lg tabular-nums">{value}</dd>
    </div>
  );
}

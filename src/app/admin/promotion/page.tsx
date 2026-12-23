import type { Metadata } from "next";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageMain, PageTitle } from "@/components/shell/page-layout";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { ChangeList } from "./change-list";

export const metadata: Metadata = { title: "진급·졸업" };

const summary: Array<{ label: string; tone: BadgeTone }> = [
  { label: "정상 진급 271", tone: "success" },
  { label: "전입 3", tone: "info" },
  { label: "전출·자퇴·휴학 5", tone: "warning" },
  { label: "유급 1", tone: "error" },
  { label: "3학년 졸업 92", tone: "serenity" },
];

export default function AdminPromotionPage() {
  return (
    <PageMain compact>
      <div className="flex flex-col gap-gutter-sm">
        <Breadcrumb items={["관리자", "진급·졸업"]} />
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm lg:gap-gutter-md">
          <div className="contents lg:flex lg:flex-wrap lg:items-center lg:gap-gutter-md">
            <PageTitle>진급·졸업</PageTitle>
            <div className="max-lg:order-last max-lg:w-full">
              <SegmentedTabs
                label="진급·졸업 단계"
                size="sm"
                mobile="chips-primary"
                defaultIndex={2}
                items={[
                  { label: "1. 진급 준비" },
                  { label: "2. 반편성 매칭" },
                  { label: "3. 변동자 검수" },
                  { label: "4. 권한 재배정 · 확정" },
                ]}
              />
            </div>
          </div>
          <Button variant="secondary" size="compact" dialog="graduate-cleanup" smallOnMobile>
            <Icon name="inventory_2" className="text-[16px] lg:text-[18px] text-primary" />
            <span>
              졸업생 보관<span className="max-lg:hidden">·최종 인증</span>
            </span>
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-gutter-xs lg:gap-gutter-sm">
        {summary.map(({ label, tone }) => (
          <Badge
            key={label}
            tone={tone}
            className="lg:px-gutter-md max-lg:py-0.5 max-lg:text-label-sm tabular-nums"
          >
            {label}
          </Badge>
        ))}
      </div>
      <ChangeList />
      <div className="max-lg:hidden flex flex-wrap items-center justify-between gap-gutter-md">
        <div
          role="note"
          className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-warning-container/60 text-on-warning-container"
        >
          <Icon name="warning" className="text-[18px] text-warning shrink-0" />
          <span className="font-body text-body-sm">3학년 1반 정담임 미지정 (4단계)</span>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <Button variant="secondary">이전 단계</Button>
          <Button>다음 단계</Button>
        </div>
      </div>
    </PageMain>
  );
}

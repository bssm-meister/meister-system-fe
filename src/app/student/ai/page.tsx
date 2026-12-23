import type { Metadata } from "next";
import { AssistantMessage, ChatPanel, UserMessage } from "@/components/ai/chat-panel";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageMain, PageTitle, SidePanel, SplitPage } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";
import { ProgressBar } from "@/components/ui/progress-bar";

export const metadata: Metadata = { title: "AI 인증 코치" };

const statusSummary: Array<{ label: string; value: React.ReactNode; className?: string }> = [
  {
    label: "총점",
    value: "714 / 900",
    className: "font-title text-title-md lg:text-title-lg text-on-surface tabular-nums",
  },
  {
    label: "인증 상태",
    value: (
      <Badge tone="warning" className="max-lg:py-0.5 max-lg:text-label-sm">
        보완 필요
      </Badge>
    ),
  },
  {
    label: "미달 영역",
    value: "외국어 능력",
    className: "font-label text-label-lg lg:font-title lg:text-title-md text-warning",
  },
  {
    label: "봉사시간",
    value: "62 / 85h",
    className:
      "font-label text-label-lg lg:font-title lg:text-title-md text-on-surface tabular-nums",
  },
];

export default function StudentAiPage() {
  return (
    <SplitPage className="max-lg:pb-16">
      <PageMain compact>
        <div className="flex flex-col gap-gutter-sm">
          <Breadcrumb items={["학생", "AI 인증 코치"]} />
          <PageTitle>AI 인증 도우미</PageTitle>
        </div>
        <ChatPanel
          label="AI 인증 상담 대화"
          placeholder="인증 기준이나 증빙 제출 방법을 물어보세요"
          suggestions={["내가 미달한 영역은?", "봉사시간은?", "이의신청 방법"]}
        >
          <UserMessage>내가 미달한 영역이랑 뭘 하면 되는지 알려줘</UserMessage>
          <AssistantMessage>
            <p className="font-body text-body-md text-pretty">
              지금 기준에 못 미친 영역은 외국어 능력 1개입니다.
            </p>
            <div className="rounded-sm lg:rounded-md bg-surface-container-lowest max-lg:border max-lg:border-outline-variant/60 p-gutter-sm lg:p-gutter-md flex flex-col gap-gutter-xs lg:gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-xs lg:gap-gutter-sm font-label text-label-lg lg:font-title lg:text-title-md">
                  <span className="text-on-surface">외국어 능력</span>
                  <span className="text-primary tabular-nums">72 / 180</span>
                </div>
                <Badge
                  tone="warning"
                  className="shrink-0 whitespace-nowrap max-lg:py-0.5 max-lg:text-label-sm"
                >
                  보완 필요
                </Badge>
              </div>
              <ProgressBar value={72} max={180} barClassName="bg-warning" />
              <div className="font-body text-body-sm text-on-surface-variant">
                필요한 증빙: 공인 어학 성적표
              </div>
            </div>
            <p className="font-body text-body-md text-pretty">
              [증빙 제출]에서 외국어 능력 › 공인 어학을 골라 성적표를 올리면 담당 선생님 심사 후
              반영됩니다.
            </p>
          </AssistantMessage>
        </ChatPanel>
      </PageMain>
      <SidePanel label="내 현황 요약 패널" className="lg:w-[380px]">
        <div className="flex flex-col gap-gutter-sm lg:gap-gutter-lg">
          <div className="pb-gutter-xs lg:pb-gutter-md border-b border-outline-variant/40">
            <span className="font-label text-label-sm lg:text-label-md text-on-surface-variant">
              실시간 인증 기준
            </span>
            <h2 className="font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface lg:mt-0.5">
              내 현황 요약
            </h2>
          </div>
          <dl className="lg:bg-surface-container-low lg:rounded-lg lg:p-gutter-md divide-y divide-outline-variant/40">
            {statusSummary.map((item) => (
              <div
                key={item.label}
                className="py-gutter-xs lg:py-gutter-md first:pt-0 last:pb-0 flex items-center justify-between gap-gutter-sm"
              >
                <dt className="font-label text-label-md text-on-surface-variant">{item.label}</dt>
                <dd className={item.className}>{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div
          role="note"
          className="rounded-lg bg-info-container/60 p-gutter-md flex items-start gap-gutter-sm max-lg:hidden"
        >
          <Icon name="info" className="text-[18px] text-info mt-0.5 shrink-0" />
          <p className="font-body text-body-sm text-on-info-container text-pretty">
            AI 코치는 현재 반영된 점수와 2026 마이스터 인증제 기준을 바탕으로 안내합니다.
          </p>
        </div>
      </SidePanel>
    </SplitPage>
  );
}

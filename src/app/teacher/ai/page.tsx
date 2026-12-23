import type { Metadata } from "next";
import { AssistantMessage, ChatPanel, UserMessage } from "@/components/ai/chat-panel";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageMain, PageTitle, SidePanel, SplitPage } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "AI 교사 도우미" };

const warnedStudents = [
  { id: "2104", name: "정우진", demerit: 21, level: 2 },
  { id: "2112", name: "한소희", demerit: 12, level: 1 },
  { id: "2119", name: "오태민", demerit: 10, level: 1 },
];

const classSummary = [
  { label: "인증 가능", value: "22 / 28명", className: "text-on-surface" },
  { label: "미심사", value: "12", className: "text-warning" },
  { label: "벌점 경고", value: "3명", className: "text-error" },
];

export default function TeacherAiPage() {
  return (
    <SplitPage className="max-lg:pb-16">
      <PageMain compact>
        <div className="flex flex-col gap-gutter-sm">
          <Breadcrumb items={["교사", "AI 교사 도우미"]} />
          <div className="flex flex-wrap items-center justify-between gap-gutter-xs lg:gap-gutter-sm">
            <PageTitle className="max-lg:w-full">AI 교사 도우미</PageTitle>
            <Badge tone="serenity" className="gap-gutter-xs max-lg:py-0.5">
              <Icon name="lock" className="text-[14px] lg:text-[16px]" />
              조회 범위: 2학년 1반 · 정담임
            </Badge>
          </div>
        </div>
        <ChatPanel
          label="AI 교사 도우미 대화"
          placeholder="담당 학급의 증빙 심사, 봉사시간, 벌점 현황을 물어보세요"
          suggestions={["이번 주 심사할 증빙", "벌점 1단계 넘은 학생", "봉사시간 미달 학생은?"]}
        >
          <UserMessage>벌점 1단계 넘은 학생</UserMessage>
          <AssistantMessage>
            <p className="font-body text-body-md text-pretty">
              2학년 1반에서 누적 벌점 10점(1단계) 이상인 학생은 총 3명입니다.
            </p>
            <ul className="rounded-sm lg:rounded-md bg-surface-container-lowest max-lg:border border-outline-variant/60 p-gutter-sm lg:p-gutter-md flex flex-col lg:gap-gutter-sm divide-y divide-outline-variant/30">
              {warnedStudents.map(({ id, name, demerit, level }) => (
                <li
                  key={id}
                  className="py-gutter-xs max-lg:first:pt-0 max-lg:last:pb-0 lg:first:pt-0 lg:last:pb-0 flex items-center justify-between gap-gutter-sm font-label text-label-lg lg:font-title lg:text-title-md tabular-nums"
                >
                  <span className="flex items-center gap-gutter-xs text-on-surface">
                    {name}
                    <span className="font-label text-label-md text-on-surface-variant">{id}</span>
                  </span>
                  <span
                    className={cn(
                      "flex items-center gap-gutter-xs lg:gap-gutter-sm",
                      level === 2 ? "text-error" : "text-warning",
                    )}
                  >
                    {demerit}점
                    <Badge
                      tone={level === 2 ? "error" : "warning"}
                      className="max-lg:py-0.5 max-lg:text-label-sm"
                    >
                      {level}단계
                    </Badge>
                  </span>
                </li>
              ))}
            </ul>
            <p className="font-body text-body-md text-pretty">
              [상벌점 관리] 또는 [담당 학생]에서 최근 부여 이력과 알림 수신 현황을 바로 확인할 수
              있습니다.
            </p>
          </AssistantMessage>
        </ChatPanel>
      </PageMain>
      <SidePanel
        label="담당 학급 현황 패널"
        className="lg:w-[320px] xl:w-[380px] max-lg:gap-gutter-sm!"
      >
        <div className="flex flex-col gap-gutter-sm lg:gap-gutter-lg">
          <div className="pb-gutter-xs lg:pb-gutter-md border-b border-outline-variant/40">
            <span className="font-label text-label-sm lg:text-label-md text-on-surface-variant">
              2학년 1반 · 정담임
            </span>
            <h2 className="font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface lg:mt-0.5">
              담당 학급 현황
            </h2>
          </div>
          <dl className="lg:bg-surface-container-low lg:rounded-lg lg:p-gutter-md divide-y divide-outline-variant/40">
            {classSummary.map(({ label, value, className }) => (
              <div
                key={label}
                className="py-gutter-xs lg:py-gutter-md first:pt-0 last:pb-0 flex items-center justify-between gap-gutter-sm"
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
        <div
          role="note"
          className="rounded-sm lg:rounded-lg bg-info-container/60 p-gutter-sm lg:p-gutter-md flex items-start gap-gutter-sm"
        >
          <Icon name="info" className="text-[18px] text-info mt-0.5 shrink-0" />
          <p className="font-body text-body-sm text-on-info-container text-pretty">
            담당 학급 밖 학생은 조회할 수 없습니다.
          </p>
        </div>
      </SidePanel>
    </SplitPage>
  );
}

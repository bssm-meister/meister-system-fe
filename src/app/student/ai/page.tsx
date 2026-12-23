import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { StaticForm } from "@/components/ui/static-form";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "AI 인증 코치" };

const statusSummary: Array<{
  caption: string;
  content: React.ReactNode;
  className?: string;
  className2?: string;
}> = [
  {
    caption: "총점",
    content: "714 / 900",
    className: "font-title text-title-lg text-on-surface tabular-nums",
    className2: "first:pt-0",
  },
  { caption: "인증 상태", content: <Badge tone="warning">보완 필요</Badge> },
  {
    caption: "미달 영역",
    content: "외국어 능력",
    className: "font-title text-title-md text-warning",
  },
  {
    caption: "봉사시간",
    content: "62 / 85h",
    className: "font-title text-title-md text-on-surface tabular-nums",
    className2: "last:pb-0",
  },
];

export default function StudentAiPage() {
  return (
    <div className="flex-1 flex min-w-0">
      <main className="flex-1 min-w-0 p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-col gap-gutter-sm">
          <nav
            aria-label="경로"
            className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant"
          >
            <span>학생</span>
            <span aria-hidden="true">›</span>
            <span className="text-on-surface">AI 인증 코치</span>
          </nav>
          <h1 className="font-headline text-headline-lg text-on-surface">AI 인증 도우미</h1>
        </div>
        <section
          aria-label="AI 인증 상담 대화"
          className="flex-1 bg-surface-container-lowest rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-lg"
        >
          <div id="chat-thread" className="flex flex-col gap-gutter-lg">
            <div className="flex justify-end">
              <div className="max-w-lg rounded-lg bg-primary-container text-on-primary-container px-gutter-md py-gutter-sm">
                <p className="font-body text-body-md text-pretty">
                  내가 미달한 영역이랑 뭘 하면 되는지 알려줘
                </p>
              </div>
            </div>
            <div className="flex items-start gap-gutter-sm">
              <div className="w-8 h-8 rounded-md bg-serenity/30 text-on-serenity flex items-center justify-center shrink-0 mt-0.5">
                <Icon name="smart_toy" className="text-[18px]" />
              </div>
              <div className="max-w-xl rounded-lg bg-surface-container-low text-on-surface p-gutter-md flex flex-col gap-gutter-md">
                <p className="font-body text-body-md text-pretty">
                  지금 기준에 못 미친 영역은 외국어 능력 1개입니다.
                </p>
                <div className="rounded-md bg-surface-container-lowest p-gutter-md flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <div className="flex items-center gap-gutter-sm">
                      <span className="font-title text-title-md text-on-surface">외국어 능력</span>
                      <span className="font-title text-title-md text-primary tabular-nums">
                        72 / 180
                      </span>
                    </div>
                    <Badge tone="warning" className="shrink-0 whitespace-nowrap">
                      보완 필요
                    </Badge>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-surface-container overflow-hidden">
                    <div className="h-full bg-warning rounded-full" style={{ width: "40%" }} />
                  </div>
                  <div className="font-body text-body-sm text-on-surface-variant">
                    필요한 증빙: 공인 어학 성적표
                  </div>
                </div>
                <p className="font-body text-body-md text-pretty">
                  [증빙 제출]에서 외국어 능력 › 공인 어학을 골라 성적표를 올리면 담당 선생님 심사 후
                  반영됩니다.
                </p>
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-outline-variant/40">
            <div className="flex flex-wrap items-center gap-gutter-xs" aria-label="추천 질문">
              <button
                type="button"
                className="inline-flex items-center px-gutter-md py-gutter-xs rounded-sm bg-surface-container text-on-surface hover:bg-surface-container-high font-label text-label-md transition-colors duration-state-change"
              >
                내가 미달한 영역은?
              </button>
              <button
                type="button"
                className="inline-flex items-center px-gutter-md py-gutter-xs rounded-sm bg-surface-container text-on-surface hover:bg-surface-container-high font-label text-label-md transition-colors duration-state-change"
              >
                봉사시간은?
              </button>
              <button
                type="button"
                className="inline-flex items-center px-gutter-md py-gutter-xs rounded-sm bg-surface-container text-on-surface hover:bg-surface-container-high font-label text-label-md transition-colors duration-state-change"
              >
                이의신청 방법
              </button>
            </div>
            <StaticForm className="flex items-center gap-gutter-sm">
              <input
                id="chat-input"
                type="text"
                placeholder="인증 기준이나 증빙 제출 방법을 물어보세요"
                aria-label="질문 입력"
                className="flex-1 px-gutter-md py-gutter-sm min-h-10 rounded-md bg-surface-container-low border-0 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:ring-2 focus:ring-primary/40"
              />
              <Button variant="primary" size="md" type="submit" className="gap-gutter-xs shrink-0">
                <Icon name="send" className="text-[18px]" />
                보내기
              </Button>
            </StaticForm>
          </div>
        </section>
      </main>
      <aside
        aria-label="내 현황 요약 패널"
        className="w-[380px] shrink-0 bg-surface-container-lowest border-l border-outline-variant/40 p-gutter-lg flex flex-col justify-between gap-gutter-lg"
      >
        <div className="flex flex-col gap-gutter-lg">
          <div className="pb-gutter-md border-b border-outline-variant/40">
            <span className="font-label text-label-md text-on-surface-variant">
              실시간 인증 기준
            </span>
            <h2 className="font-headline text-headline-md text-on-surface mt-0.5">내 현황 요약</h2>
          </div>
          <dl className="bg-surface-container-low rounded-lg p-gutter-md divide-y divide-outline-variant/40">
            {statusSummary.map((item) => (
              <div
                key={item.caption}
                className={cn(
                  "py-gutter-md flex items-center justify-between gap-gutter-sm",
                  item.className2,
                )}
              >
                <dt className="font-label text-label-md text-on-surface-variant">{item.caption}</dt>
                <dd className={item.className}>{item.content}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div
          role="note"
          className="rounded-lg bg-info-container/60 p-gutter-md flex items-start gap-gutter-sm"
        >
          <Icon name="info" className="text-[18px] text-info mt-0.5 shrink-0" />
          <p className="font-body text-body-sm text-on-info-container text-pretty">
            AI 코치는 현재 반영된 점수와 2026 마이스터 인증제 기준을 바탕으로 안내합니다.
          </p>
        </div>
      </aside>
    </div>
  );
}

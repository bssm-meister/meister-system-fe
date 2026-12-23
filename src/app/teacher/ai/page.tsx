import type { Metadata } from "next";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { StaticForm } from "@/components/ui/static-form";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "AI 교사 도우미" };

const warnedStudents: Array<{
  title: string;
  caption: string;
  title2: string;
  className: string;
  text: string;
  badgeTone: BadgeTone;
  className2: string;
}> = [
  {
    title: "정우진",
    caption: "2104",
    title2: "21점",
    className: "text-error",
    text: "2단계",
    badgeTone: "error",
    className2: "pb-gutter-xs",
  },
  {
    title: "한소희",
    caption: "2112",
    title2: "12점",
    className: "text-warning",
    text: "1단계",
    badgeTone: "warning",
    className2: "py-gutter-xs",
  },
  {
    title: "오태민",
    caption: "2119",
    title2: "10점",
    className: "text-warning",
    text: "1단계",
    badgeTone: "warning",
    className2: "pt-gutter-xs",
  },
];

const classSummary: Array<{
  caption: string;
  title: string;
  className: string;
  className2?: string;
}> = [
  {
    caption: "인증 가능",
    title: "22 / 28명",
    className: "text-on-surface",
    className2: "first:pt-0",
  },
  { caption: "미심사", title: "12", className: "text-warning" },
  { caption: "벌점 경고", title: "3명", className: "text-error", className2: "last:pb-0" },
];

export default function TeacherAiPage() {
  return (
    <div className="flex-1 flex min-w-0">
      <main className="flex-1 min-w-0 p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-col gap-gutter-sm">
          <nav
            aria-label="경로"
            className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant"
          >
            <span>교사</span>
            <span aria-hidden="true">›</span>
            <span className="text-on-surface">AI 교사 도우미</span>
          </nav>
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h1 className="font-headline text-headline-lg text-on-surface">AI 교사 도우미</h1>
            <Badge tone="serenity" className="gap-gutter-xs">
              <Icon name="lock" className="text-[16px]" />
              <span>조회 범위: 2학년 1반 · 정담임</span>
            </Badge>
          </div>
        </div>
        <section
          aria-label="AI 교사 도우미 대화"
          className="flex-1 bg-surface-container-lowest rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-lg"
        >
          <div id="chat-thread" className="flex flex-col gap-gutter-lg">
            <div className="flex justify-end">
              <div className="max-w-lg rounded-lg bg-primary-container text-on-primary-container px-gutter-md py-gutter-sm">
                <p className="font-body text-body-md text-pretty">벌점 1단계 넘은 학생</p>
              </div>
            </div>
            <div className="flex items-start gap-gutter-sm">
              <div className="w-8 h-8 rounded-md bg-serenity/30 text-on-serenity flex items-center justify-center shrink-0 mt-0.5">
                <Icon name="smart_toy" className="text-[18px]" />
              </div>
              <div className="max-w-xl rounded-lg bg-surface-container-low text-on-surface p-gutter-md flex flex-col gap-gutter-md">
                <p className="font-body text-body-md text-pretty">
                  2학년 1반에서 누적 벌점 10점(1단계) 이상인 학생은 총 3명입니다.
                </p>
                <div className="rounded-md bg-surface-container-lowest p-gutter-md flex flex-col gap-gutter-sm divide-y divide-outline-variant/30">
                  {warnedStudents.map((item) => (
                    <div
                      key={item.title}
                      className={cn(
                        "flex items-center justify-between gap-gutter-sm",
                        item.className2,
                      )}
                    >
                      <div className="flex items-center gap-gutter-xs">
                        <span className="font-title text-title-md text-on-surface">
                          {item.title}
                        </span>
                        <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                          {item.caption}
                        </span>
                      </div>
                      <div className="flex items-center gap-gutter-sm tabular-nums">
                        <span className={cn("font-title text-title-md", item.className)}>
                          {item.title2}
                        </span>
                        <Badge tone={item.badgeTone}>{item.text}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="font-body text-body-md text-pretty">
                  [상벌점 관리] 또는 [담당 학생]에서 최근 부여 이력과 알림 수신 현황을 바로 확인할
                  수 있습니다.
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
                이번 주 심사할 증빙
              </button>
              <button
                type="button"
                className="inline-flex items-center px-gutter-md py-gutter-xs rounded-sm bg-surface-container text-on-surface hover:bg-surface-container-high font-label text-label-md transition-colors duration-state-change"
              >
                벌점 1단계 넘은 학생
              </button>
              <button
                type="button"
                className="inline-flex items-center px-gutter-md py-gutter-xs rounded-sm bg-surface-container text-on-surface hover:bg-surface-container-high font-label text-label-md transition-colors duration-state-change"
              >
                봉사시간 미달 학생은?
              </button>
            </div>
            <StaticForm className="flex items-center gap-gutter-sm">
              <input
                id="chat-input"
                type="text"
                placeholder="담당 학급의 증빙 심사, 봉사시간, 벌점 현황을 물어보세요"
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
        aria-label="담당 학급 현황 패널"
        className="w-[320px] xl:w-[380px] shrink-0 bg-surface-container-lowest border-l border-outline-variant/40 p-gutter-lg flex flex-col justify-between gap-gutter-lg"
      >
        <div className="flex flex-col gap-gutter-lg">
          <div className="pb-gutter-md border-b border-outline-variant/40">
            <span className="font-label text-label-md text-on-surface-variant">
              2학년 1반 · 정담임
            </span>
            <h2 className="font-headline text-headline-md text-on-surface mt-0.5">
              담당 학급 현황
            </h2>
          </div>
          <dl className="bg-surface-container-low rounded-lg p-gutter-md divide-y divide-outline-variant/40">
            {classSummary.map((item) => (
              <div
                key={item.caption}
                className={cn(
                  "py-gutter-md flex items-center justify-between gap-gutter-sm",
                  item.className2,
                )}
              >
                <dt className="font-label text-label-md text-on-surface-variant">{item.caption}</dt>
                <dd className={cn("font-title text-title-lg tabular-nums", item.className)}>
                  {item.title}
                </dd>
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
            담당 학급 밖 학생은 조회할 수 없습니다.
          </p>
        </div>
      </aside>
    </div>
  );
}

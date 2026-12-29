"use client";

import { useState } from "react";
import { AssistantMessage, ChatPanel } from "@/components/ai/chat-panel";
import { MarkdownDoc } from "@/components/legal/markdown-doc";
import { PageMain, PageTitle, SidePanel, SplitPage } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { aiApi, ApiError, studentApi, useAcademicYear, useAuth, volunteerApi } from "@/lib/api";
import type { StudentRecommendationsResult } from "@/lib/api/endpoints/ai";
import { certStatusText, certStatusTone, formatHours, formatScore } from "@/lib/certification";
import { ErrorNotice } from "@/components/ui/error-notice";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";

async function sendChat(message: string, conversationId: string | null) {
  const res = await aiApi.studentChat({ message, conversation_id: conversationId });
  return {
    reply: res.reply,
    conversationId: res.conversation_id,
    analysisSource: res.analysis_source,
    fallbackUsed: res.fallback_used,
  };
}

export function StudentAiView() {
  const { user } = useAuth();
  const { year } = useAcademicYear();
  const studentId = user?.student_id ?? null;

  return (
    <SplitPage className="max-lg:pb-16">
      <PageMain compact>
        <PageTitle>AI 인증 코치</PageTitle>
        <ChatPanel
          label="AI 인증 상담 대화"
          placeholder="인증 기준이나 증빙 제출 방법을 물어보세요"
          suggestions={["내가 미달한 영역은?", "봉사시간 얼마나 남았어?", "추천 활동 알려줘"]}
          onSend={sendChat}
          disabled={!studentId}
          disabledReason={!studentId ? "학생 계정에서만 상담을 이용할 수 있습니다." : undefined}
        >
          <AssistantMessage>
            <p className="font-body text-body-md text-pretty">
              안녕하세요! 인증 현황과 봉사시간, 미달 영역을 채우는 방법을 알려 드립니다. 궁금한
              내용을 입력해 주세요.
            </p>
          </AssistantMessage>
        </ChatPanel>
      </PageMain>
      <SidePanel label="내 현황 요약" className="lg:w-[380px]">
        <div className="flex flex-col gap-gutter-sm lg:gap-gutter-lg">
          <h2 className="pb-gutter-xs lg:pb-gutter-md border-b border-outline-variant/40 font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface">
            {year}학년도 내 현황
          </h2>
          {studentId ? (
            <>
              <StatusSummary studentId={studentId} year={year} />
              <Recommendations studentId={studentId} />
            </>
          ) : null}
        </div>
        <p className="font-body text-body-sm text-on-surface-variant text-pretty">
          AI 답변은 틀릴 수 있습니다. 정확한 점수와 기준은 내 현황에서 확인하거나 담당 선생님께
          문의해 주세요.
        </p>
      </SidePanel>
    </SplitPage>
  );
}

function StatusSummary({ studentId, year }: { studentId: number; year: number }) {
  const status = useKeyedLoad(`${studentId}:${year}`, () =>
    studentApi.certificationStatus(studentId, { year }),
  );
  const volunteer = useKeyedLoad("me", () => volunteerApi.myStats());

  return (
    <>
      {status.error ? <ErrorNotice onRetry={status.reload}>{status.error}</ErrorNotice> : null}
      {volunteer.error ? <ErrorNotice onRetry={volunteer.reload}>{volunteer.error}</ErrorNotice> : null}
      {status.isLoading || volunteer.isLoading ? (
        <p role="status" className="font-body text-body-sm text-on-surface-variant">
          내 현황을 불러오는 중입니다...
        </p>
      ) : null}
      {status.data || volunteer.data ? (
        <dl className="lg:bg-surface-container-low lg:rounded-lg lg:p-gutter-md divide-y divide-outline-variant/40">
          {status.data ? (
            <>
              <SummaryRow label="총점">
                {formatScore(status.data.total_score)} /{" "}
                {formatScore(status.data.max_possible_score)}
              </SummaryRow>
              <SummaryRow label="인증 상태">
                <Badge tone={certStatusTone(status.data.cert_status)} size="sm">
                  {certStatusText(status.data.cert_status)}
                </Badge>
              </SummaryRow>
              <SummaryRow label="미달 영역">
                {status.data.unmet_areas.length > 0 ? status.data.unmet_areas.join(", ") : "없음"}
              </SummaryRow>
            </>
          ) : null}
          {volunteer.data ? (
            <SummaryRow label="누적 봉사시간">
              {volunteer.data.goal_hours > 0
                ? `${formatHours(volunteer.data.cumulative_hours)} / ${formatHours(volunteer.data.goal_hours)}`
                : formatHours(volunteer.data.cumulative_hours)}
            </SummaryRow>
          ) : null}
        </dl>
      ) : null}
    </>
  );
}

function SummaryRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="py-gutter-xs lg:py-gutter-md first:pt-0 last:pb-0 flex items-center justify-between gap-gutter-sm">
      <dt className="font-label text-label-md text-on-surface-variant shrink-0">{label}</dt>
      <dd className="font-title text-title-md text-on-surface tabular-nums text-right">
        {children}
      </dd>
    </div>
  );
}

function Recommendations({ studentId }: { studentId: number }) {
  const [result, setResult] = useState<StudentRecommendationsResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setIsLoading(true);
    setError(null);
    try {
      setResult(await aiApi.studentRecommendations({ student_id: studentId }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "추천 활동을 받지 못했습니다.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-gutter-sm">
      <Button
        variant="secondary"
        size="compact"
        disabled={isLoading}
        onClick={() => void load()}
        className="w-full gap-gutter-xs"
      >
        <Icon name="auto_awesome" className="text-[18px] text-primary" />
        {isLoading ? "추천을 받는 중..." : result ? "추천 다시 받기" : "미달 영역 추천 활동 보기"}
      </Button>
      {error ? <ErrorNotice onRetry={() => void load()}>{error}</ErrorNotice> : null}
      {result ? (
        <section
          aria-label="추천 활동"
          className="rounded-md bg-surface-container-low p-gutter-md flex flex-col gap-gutter-xs"
        >
          {result.recommendations.length === 0 ? (
            <p className="font-body text-body-sm text-on-surface-variant">
              지금은 추천할 활동이 없습니다.
            </p>
          ) : (
            <ul className="flex flex-col gap-gutter-xs">
              {result.recommendations.map((rec, index) => (
                <li
                  key={`${rec.area_name}-${rec.item_name}-${index}`}
                  className="rounded-sm bg-surface-container-lowest p-gutter-sm flex flex-col gap-gutter-xs"
                >
                  <div className="flex items-start justify-between gap-gutter-sm">
                    <span className="font-label text-label-md text-on-surface">
                      {rec.area_name} · {rec.item_name}
                    </span>
                    <span className="font-label text-label-md text-primary tabular-nums whitespace-nowrap">
                      예상 +{formatScore(rec.estimated_score)}
                    </span>
                  </div>
                  <MarkdownDoc markdown={rec.guide} compact />
                </li>
              ))}
            </ul>
          )}
          {result.fallback_used ? (
            <p className="font-body text-body-sm text-on-surface-variant">
              지금은 AI를 쓸 수 없어 정해진 규칙으로 고른 추천입니다.
            </p>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

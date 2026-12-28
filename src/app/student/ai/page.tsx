"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import {
  AssistantMessage,
  ChatPanel,
  formatAnalysisSourceLabel,
} from "@/components/ai/chat-panel";
import { MarkdownDoc } from "@/components/legal/markdown-doc";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageMain, PageTitle, SidePanel, SplitPage } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import {
  aiApi,
  ApiError,
  studentApi,
  useAcademicYear,
  useAuth,
} from "@/lib/api";
import type { StudentRecommendationsResult } from "@/lib/api/endpoints/ai";
import type { AnnualCertificationStatus } from "@/lib/api/endpoints/student";

function StudentAiContent() {
  const { user } = useAuth();
  const { year } = useAcademicYear();
  const studentId = user?.student_id ?? null;

  const [status, setStatus] = useState<AnnualCertificationStatus | null>(null);
  const [recs, setRecs] = useState<StudentRecommendationsResult | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);
  const [isLoadingRecs, setIsLoadingRecs] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!studentId) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      setIsLoadingStatus(true);
      setError(null);
      void studentApi
        .certificationStatus(studentId, { year })
        .then((res) => {
          if (!cancelled) setStatus(res);
        })
        .catch((err) => {
          if (!cancelled) {
            setError(err instanceof ApiError ? err.message : "내 현황 정보를 불러오지 못했습니다.");
          }
        })
        .finally(() => {
          if (!cancelled) setIsLoadingStatus(false);
        });
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [studentId, year]);

  const loadRecommendations = useCallback(async () => {
    if (!studentId || isLoadingRecs) return;
    setIsLoadingRecs(true);
    setError(null);
    try {
      const res = await aiApi.studentRecommendations({ student_id: studentId });
      setRecs(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "추천 활동을 불러오지 못했습니다.");
    } finally {
      setIsLoadingRecs(false);
    }
  }, [isLoadingRecs, studentId]);

  async function handleChatSend(message: string, conversationId: string | null) {
    const res = await aiApi.studentChat({
      message,
      conversation_id: conversationId,
    });
    return {
      reply: res.reply,
      conversationId: res.conversation_id,
      analysisSource: res.analysis_source,
      fallbackUsed: res.fallback_used,
    };
  }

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
          suggestions={["내가 미달한 영역은?", "봉사시간 얼마나 남았어?", "추천 활동 알려줘"]}
          onSend={handleChatSend}
          disabled={!studentId}
          disabledReason={!studentId ? "학생 계정에서만 상담을 이용할 수 있습니다." : undefined}
        >
          <AssistantMessage>
            <p className="font-body text-body-md text-pretty">
              안녕하세요! {year}학년도 마이스터 인증 현황과 봉사시간, 미달 영역 보완 방법을
              안내해 드립니다. 궁금한 내용을 입력해 주세요.
            </p>
          </AssistantMessage>
        </ChatPanel>
      </PageMain>

      <SidePanel label="내 현황 요약 패널" className="lg:w-[380px]">
        <div className="flex flex-col gap-gutter-sm lg:gap-gutter-lg">
          <div className="pb-gutter-xs lg:pb-gutter-md border-b border-outline-variant/40">
            <span className="font-label text-label-sm lg:text-label-md text-on-surface-variant">
              {year}학년도 실시간 인증 기준
            </span>
            <h2 className="font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface lg:mt-0.5">
              내 현황 요약
            </h2>
          </div>

          {error ? (
            <div
              role="alert"
              className="rounded-md bg-error-container px-gutter-sm py-gutter-xs font-body text-body-sm text-error"
            >
              {error}
            </div>
          ) : null}

          <dl className="lg:bg-surface-container-low lg:rounded-lg lg:p-gutter-md divide-y divide-outline-variant/40">
            <SummaryRow
              label="총점"
              value={
                isLoadingStatus
                  ? "—"
                  : status
                    ? `${status.total_score} / ${status.max_possible_score}`
                    : "—"
              }
            />
            <SummaryRow
              label="인증 상태"
              value={
                status ? (
                  <Badge
                    tone={
                      status.cert_status === "달성"
                        ? "success"
                        : status.cert_status === "검토중"
                          ? "info"
                          : "warning"
                    }
                    size="sm"
                  >
                    {status.cert_status}
                  </Badge>
                ) : (
                  "—"
                )
              }
            />
            <SummaryRow
              label="미달 영역"
              value={
                status
                  ? status.unmet_areas.length > 0
                    ? status.unmet_areas.join(", ")
                    : "없음"
                  : "—"
              }
            />
            <SummaryRow
              label="봉사시간"
              value={status ? `${status.volunteer_hours} / 85h` : "—"}
            />
          </dl>

          <div className="flex flex-col gap-gutter-sm">
            <Button
              variant="secondary"
              size="compact"
              disabled={!studentId || isLoadingRecs}
              onClick={() => void loadRecommendations()}
              className="w-full gap-gutter-xs"
            >
              <Icon name="auto_awesome" className="text-[18px] text-primary" />
              {isLoadingRecs ? "추천 생성 중..." : "미달 영역 추천 활동 보기"}
            </Button>
            {recs ? (
              <div className="rounded-md bg-surface-container-low p-gutter-md flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-md text-on-surface">추천 활동</span>
                  {(() => {
                    const badge = formatAnalysisSourceLabel(
                      recs.analysis_source,
                      recs.fallback_used,
                    );
                    return (
                      <Badge tone={badge.tone} size="sm">
                        {badge.label}
                      </Badge>
                    );
                  })()}
                </div>
                {recs.recommendations.length === 0 ? (
                  <p className="font-body text-body-sm text-on-surface-variant">
                    현재 추천할 미달 활동이 없습니다.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-gutter-xs">
                    {recs.recommendations.map((rec, idx) => (
                      <li
                        key={`${rec.area_name}-${rec.item_name}-${idx}`}
                        className="rounded-sm bg-surface-container-lowest p-gutter-sm flex flex-col gap-0.5"
                      >
                        <div className="flex items-center justify-between gap-gutter-xs">
                          <span className="font-label text-label-md text-on-surface">
                            {rec.area_name} · {rec.item_name}
                          </span>
                          <span className="font-label text-label-sm text-primary tabular-nums">
                            +{rec.estimated_score}점
                          </span>
                        </div>
                        <MarkdownDoc markdown={rec.guide} compact />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}
          </div>
        </div>
        <div
          role="note"
          className="rounded-lg bg-info-container/60 p-gutter-md flex items-start gap-gutter-sm max-lg:hidden"
        >
          <Icon name="info" className="text-[18px] text-info mt-0.5 shrink-0" />
          <p className="font-body text-body-sm text-on-info-container text-pretty">
            AI 코치는 현재 반영된 점수와 {year} 마이스터 인증제 기준을 바탕으로 안내합니다.
          </p>
        </div>
      </SidePanel>
    </SplitPage>
  );
}

function SummaryRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="py-gutter-xs lg:py-gutter-md first:pt-0 last:pb-0 flex items-center justify-between gap-gutter-sm">
      <dt className="font-label text-label-md text-on-surface-variant shrink-0">{label}</dt>
      <dd className="font-title text-title-md text-on-surface tabular-nums text-right">{value}</dd>
    </div>
  );
}

export default function StudentAiPage() {
  return (
    <Suspense fallback={<PageMain>AI 인증 코치를 불러오는 중...</PageMain>}>
      <StudentAiContent />
    </Suspense>
  );
}

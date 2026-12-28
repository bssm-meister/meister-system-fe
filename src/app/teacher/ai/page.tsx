"use client";

import { Suspense, useEffect, useState } from "react";
import { AssistantMessage, ChatPanel } from "@/components/ai/chat-panel";
import { MarkdownDoc } from "@/components/legal/markdown-doc";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageMain, PageTitle, SidePanel, SplitPage } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";
import {
  aiApi,
  ApiError,
  teacherApi,
  useAcademicYear,
  useAuth,
} from "@/lib/api";

type DashboardMetrics = {
  academic_year?: number;
  pending_submissions_count?: number;
  appeals_count?: number;
  pending_volunteer_plans_count?: number;
  pending_volunteer_records_count?: number;
  threshold_alert_students_count?: number;
  class_achievement_rate?: number;
};

function TeacherAiContent() {
  const { user } = useAuth();
  const { year } = useAcademicYear();

  const [manualGrade, setManualGrade] = useState<number>(1);
  const [manualClassNo, setManualClassNo] = useState<number>(1);
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [error, setError] = useState<string | null>(null);

  const grade = user?.grade ?? manualGrade;
  const classNo = user?.class_no ?? manualClassNo;

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      setError(null);
      void teacherApi
        .dashboard({ year })
        .then((res) => {
          if (!cancelled) setMetrics(res as DashboardMetrics);
        })
        .catch((err) => {
          if (!cancelled) {
            setError(err instanceof ApiError ? err.message : "학급 현황을 불러오지 못했습니다.");
          }
        });
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [year]);

  async function handleChatSend(message: string, conversationId: string | null) {
    const res = await aiApi.teacherChat({
      message,
      grade,
      class_no: classNo,
      conversation_id: conversationId,
    });
    const extra =
      res.at_risk_students && res.at_risk_students.length > 0 ? (
        <ul className="rounded-sm bg-surface-container-lowest p-gutter-sm divide-y divide-outline-variant/30">
          {res.at_risk_students.map((student) => (
            <li
              key={student.student_id}
              className="py-1 flex items-center justify-between gap-gutter-sm font-label text-label-md tabular-nums"
            >
              <span>
                {student.name} (#{student.student_id})
              </span>
              <Badge tone="warning" size="sm">
                봉사 {student.hours}h
              </Badge>
            </li>
          ))}
        </ul>
      ) : null;

    return {
      reply: res.reply,
      conversationId: res.conversation_id,
      analysisSource: res.analysis_source,
      fallbackUsed: res.fallback_used,
      extra,
    };
  }

  const scopeLabel =
    user?.grade && user?.class_no
      ? `${user.grade}학년 ${user.class_no}반 · ${user.position ?? "담임"}`
      : `${grade}학년 ${classNo}반`;

  return (
    <SplitPage className="max-lg:pb-16">
      <PageMain compact>
        <div className="flex flex-col gap-gutter-sm">
          <Breadcrumb items={["교사", "AI 교사 도우미"]} />
          <div className="flex flex-wrap items-center justify-between gap-gutter-xs lg:gap-gutter-sm">
            <PageTitle className="max-lg:w-full">AI 교사 도우미</PageTitle>
            <Badge tone="serenity" className="gap-gutter-xs max-lg:py-0.5">
              <Icon name="lock" className="text-[14px] lg:text-[16px]" />
              조회 범위: {scopeLabel}
            </Badge>
          </div>
          {!user?.grade || !user?.class_no ? (
            <div className="flex flex-wrap items-center gap-gutter-xs">
              <select
                aria-label="학년"
                value={grade}
                onChange={(e) => setManualGrade(Number(e.target.value))}
                className="min-h-9 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm"
              >
                <option value={1}>1학년</option>
                <option value={2}>2학년</option>
                <option value={3}>3학년</option>
              </select>
              <input
                type="number"
                aria-label="반"
                min={1}
                max={127}
                value={classNo}
                onChange={(e) => setManualClassNo(Math.max(1, Number(e.target.value) || 1))}
                className="w-20 min-h-9 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm tabular-nums"
              />
            </div>
          ) : null}
        </div>
        <ChatPanel
          label="AI 교사 도우미 대화"
          placeholder="담당 학급의 인증 현황, 봉사시간 미달 학생을 물어보세요"
          suggestions={["우리 반 인증 현황 요약", "봉사시간 미달 학생은?", "학급 지도 방안 제안"]}
          onSend={handleChatSend}
        >
          <AssistantMessage>
            <MarkdownDoc
              markdown={`**${scopeLabel}** 학급의 봉사시간 지원 대상과 인증 현황을 분석해 드립니다. 질문을 입력해 주세요.`}
              compact
              className="text-on-surface [&_p]:text-on-surface"
            />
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
              {year}학년도 · {scopeLabel}
            </span>
            <h2 className="font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface lg:mt-0.5">
              담당 학급 현황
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
          <dl className="lg:bg-surface-container-low lg:rounded-lg lg:p-gutter-md divide-y divide-outline-variant/40 tabular-nums">
            <Row
              label="학급 달성률"
              value={
                metrics ? `${(metrics.class_achievement_rate ?? 0).toFixed(1)}%` : "—"
              }
            />
            <Row
              label="미심사 증빙"
              value={metrics ? `${metrics.pending_submissions_count ?? 0}건` : "—"}
            />
            <Row
              label="이의신청 대기"
              value={metrics ? `${metrics.appeals_count ?? 0}건` : "—"}
            />
            <Row
              label="봉사 계획 대기"
              value={metrics ? `${metrics.pending_volunteer_plans_count ?? 0}건` : "—"}
            />
            <Row
              label="봉사 기록 대기"
              value={metrics ? `${metrics.pending_volunteer_records_count ?? 0}건` : "—"}
            />
            <Row
              label="벌점 임계치 경고"
              value={metrics ? `${metrics.threshold_alert_students_count ?? 0}명` : "—"}
            />
          </dl>
        </div>
        <div
          role="note"
          className="rounded-sm lg:rounded-lg bg-info-container/60 p-gutter-sm lg:p-gutter-md flex items-start gap-gutter-sm"
        >
          <Icon name="info" className="text-[18px] text-info mt-0.5 shrink-0" />
          <p className="font-body text-body-sm text-on-info-container text-pretty">
            권한 범위 밖의 학급 학생은 서버에서 조회가 차단됩니다.
          </p>
        </div>
      </SidePanel>
    </SplitPage>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="py-gutter-xs lg:py-gutter-sm first:pt-0 last:pb-0 flex items-center justify-between gap-gutter-sm">
      <dt className="font-label text-label-md text-on-surface-variant">{label}</dt>
      <dd className="font-title text-title-md text-on-surface">{value}</dd>
    </div>
  );
}

export default function TeacherAiPage() {
  return (
    <Suspense fallback={<PageMain>AI 교사 도우미를 불러오는 중...</PageMain>}>
      <TeacherAiContent />
    </Suspense>
  );
}

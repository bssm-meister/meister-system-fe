"use client";

import Link from "next/link";
import { useState } from "react";
import { formatHours } from "@/lib/certification";
import { AssistantMessage, ChatPanel } from "@/components/ai/chat-panel";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { PageTitle } from "@/components/shell/page-layout";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { aiApi, useAuth } from "@/lib/api";
import { filterSelectClass } from "../students/class-filter";

export function TeacherAiClient() {
  const { user } = useAuth();
  const { open } = useDialog();
  const hasOwnClass = Boolean(user?.grade && user.class_no);
  const [pickedGrade, setPickedGrade] = useState(1);
  const [pickedClassNo, setPickedClassNo] = useState(1);

  const grade = user?.grade ?? pickedGrade;
  const classNo = user?.class_no ?? pickedClassNo;
  const className = `${grade}학년 ${classNo}반`;

  async function handleSend(message: string, conversationId: string | null) {
    const res = await aiApi.teacherChat({
      message,
      grade,
      class_no: classNo,
      conversation_id: conversationId,
    });
    return {
      reply: res.reply,
      conversationId: res.conversation_id,
      analysisSource: res.analysis_source,
      fallbackUsed: res.fallback_used,
      extra:
        res.at_risk_students?.length > 0 ? (
          <ul className="rounded-sm bg-surface-container-lowest px-gutter-sm divide-y divide-outline-variant/30">
            {res.at_risk_students.map((student) => (
              <li key={student.student_id}>
                <Link
                  href={`/teacher/students/${student.student_id}`}
                  className="min-h-10 flex items-center justify-between gap-gutter-sm font-label text-label-md text-on-surface tabular-nums hover:underline"
                >
                  {student.name}
                  <span className="text-on-surface-variant">봉사 {formatHours(student.hours)}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null,
    };
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <PageTitle>AI 교사 도우미</PageTitle>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <Button
            variant="secondary"
            size="compact"
            label="md"
            onClick={() => open("ai-criteria-pdf", { data: { defaultGrade: grade } })}
            className="gap-gutter-xs"
          >
            <Icon name="auto_awesome" className="text-[16px] text-primary" />
            운영계획 PDF 분석
          </Button>
          {hasOwnClass ? (
            <span className="font-label text-label-md text-on-surface-variant tabular-nums">
              {className}
            </span>
          ) : (
            <div className="flex items-center gap-gutter-sm">
              <select
                aria-label="학년"
                value={grade}
                onChange={(event) => setPickedGrade(Number(event.target.value))}
                className={filterSelectClass}
              >
                <option value={1}>1학년</option>
                <option value={2}>2학년</option>
                <option value={3}>3학년</option>
              </select>
              <label className="inline-flex items-center gap-gutter-xs font-label text-label-md text-on-surface">
                <input
                  type="number"
                  min={1}
                  value={classNo}
                  onChange={(event) =>
                    setPickedClassNo(Math.max(1, Math.trunc(Number(event.target.value)) || 1))
                  }
                  className="w-16 min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md tabular-nums"
                />
                반
              </label>
            </div>
          )}
        </div>
      </div>
      {/* 반을 바꾸면 이전 반에 대한 대화를 이어 가지 않고 새로 시작한다. */}
      <ChatPanel
        key={className}
        label="AI 교사 도우미 대화"
        placeholder="인증 현황이나 봉사시간을 물어보세요"
        suggestions={["우리 반 인증 현황 요약", "봉사시간이 부족한 학생은?", "학급 지도 방안 제안"]}
        onSend={handleSend}
      >
        <AssistantMessage>
          <p className="font-body text-body-md text-pretty">
            <strong>{className}</strong>의 인증 현황과 봉사시간을 살펴보고 답해 드립니다. AI 답변은
            틀릴 수 있으니 중요한 내용은 담당 학생 화면에서 확인해 주세요.
          </p>
        </AssistantMessage>
      </ChatPanel>
    </>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { MarkdownDoc } from "@/components/legal/markdown-doc";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ApiError } from "@/lib/api";

export function formatAnalysisSourceLabel(
  source?: string,
  fallbackUsed?: boolean,
): { label: string; tone: BadgeTone } {
  const upper = (source ?? "").toUpperCase();
  if (upper.includes("OPENAI")) {
    return { label: "OpenAI 분석", tone: "serenity" };
  }
  if (upper.includes("GEMINI")) {
    return { label: "Gemini 분석", tone: "info" };
  }
  if (fallbackUsed || upper.includes("FALLBACK") || upper.includes("RULE")) {
    return { label: "규칙 기반 요약", tone: "warning" };
  }
  return { label: "AI 분석", tone: "serenity" };
}

export type ChatReplyPayload = {
  reply: string;
  conversationId?: string;
  analysisSource?: string;
  fallbackUsed?: boolean;
  extra?: React.ReactNode;
};

type ChatMessageEntry = {
  id: string;
  role: "user" | "assistant";
  content: React.ReactNode;
  analysisSource?: string;
  fallbackUsed?: boolean;
  extra?: React.ReactNode;
};

type ChatPanelProps = {
  label: string;
  placeholder: string;
  suggestions: string[];
  /** 처음부터 보이는 환영/예시 대화 */
  children?: React.ReactNode;
  /** 실제 AI API 호출 핸들러 */
  onSend: (message: string, conversationId: string | null) => Promise<ChatReplyPayload>;
  disabled?: boolean;
  disabledReason?: string;
};

export function UserMessage({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[85%] lg:max-w-lg rounded-md lg:rounded-lg bg-primary-container text-on-primary-container px-gutter-md py-gutter-sm">
        <p className="font-body text-body-md text-pretty whitespace-pre-wrap">{children}</p>
      </div>
    </div>
  );
}

/** AI의 답변. 글과 카드를 함께 담는다. */
export function AssistantMessage({
  children,
  analysisSource,
  fallbackUsed,
}: {
  children: React.ReactNode;
  analysisSource?: string;
  fallbackUsed?: boolean;
}) {
  const sourceBadge = analysisSource
    ? formatAnalysisSourceLabel(analysisSource, fallbackUsed)
    : null;

  return (
    <div className="flex items-start gap-gutter-sm">
      <div className="w-8 h-8 rounded-sm lg:rounded-md bg-serenity-soft text-on-serenity-soft flex items-center justify-center shrink-0 mt-0.5">
        <Icon name="smart_toy" className="text-[18px]" />
      </div>
      <div className="min-w-0 max-lg:flex-1 lg:max-w-2xl rounded-md lg:rounded-lg bg-surface-container-low text-on-surface p-gutter-md flex flex-col gap-gutter-sm">
        {children}
        {sourceBadge ? (
          <div className="flex flex-wrap items-center gap-gutter-xs pt-1 border-t border-outline-variant/30">
            <Badge tone={sourceBadge.tone} size="sm">
              {sourceBadge.label}
            </Badge>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** 상담 대화 패널 (실제 AI API 비동기 통신 + conversation_id 유지 + Markdown 렌더링). */
export function ChatPanel({
  label,
  placeholder,
  suggestions,
  children,
  onSend,
  disabled = false,
  disabledReason,
}: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessageEntry[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  /** 답을 받지 못한 질문. 다시 시도할 때 그대로 다시 보낸다. */
  const [failed, setFailed] = useState<{ text: string; message: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // 화면을 처음 열 때는 대화 끝으로 내리지 않는다.
    if (messages.length === 0) return;
    endRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [messages, isSending]);

  function fillDraft(text: string) {
    setDraft(text);
    inputRef.current?.focus();
  }

  function sendMessage(event: React.FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || isSending || disabled) return;

    setMessages((current) => [
      ...current,
      { id: `u-${Date.now()}`, role: "user", content: text },
    ]);
    setDraft("");
    void requestReply(text);
  }

  async function requestReply(text: string) {
    setFailed(null);
    setIsSending(true);
    try {
      const response = await onSend(text, conversationId);
      if (response.conversationId) {
        setConversationId(response.conversationId);
      }
      setMessages((current) => [
        ...current,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: (
            <MarkdownDoc
              markdown={response.reply}
              compact
              className="text-on-surface [&_p]:text-on-surface [&_li]:text-on-surface"
            />
          ),
          analysisSource: response.analysisSource,
          fallbackUsed: response.fallbackUsed,
          extra: response.extra,
        },
      ]);
    } catch (err) {
      setFailed({
        text,
        message: err instanceof ApiError ? err.message : "AI 답변을 받지 못했습니다.",
      });
    } finally {
      setIsSending(false);
    }
  }

  return (
    <section
      aria-label={label}
      className="flex-1 lg:bg-surface-container-lowest lg:rounded-lg lg:p-gutter-lg flex flex-col lg:justify-between gap-gutter-md lg:gap-gutter-lg"
    >
      <div role="log" className="flex flex-col gap-gutter-md lg:gap-gutter-lg overflow-y-auto">
        {children}
        {messages.map((message) =>
          message.role === "user" ? (
            <UserMessage key={message.id}>{message.content}</UserMessage>
          ) : (
            <AssistantMessage
              key={message.id}
              analysisSource={message.analysisSource}
              fallbackUsed={message.fallbackUsed}
            >
              {message.content}
              {message.extra}
            </AssistantMessage>
          ),
        )}
        {isSending ? (
          <AssistantMessage>
            <p className="font-body text-body-sm text-on-surface-variant">
              답변을 생성하는 중입니다...
            </p>
          </AssistantMessage>
        ) : null}
        {failed ? (
          <div
            role="alert"
            className="rounded-md bg-error-container px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm font-body text-body-sm text-error"
          >
            {failed.message}
            <Button variant="dangerText" size="sm" onClick={() => void requestReply(failed.text)}>
              다시 시도
            </Button>
          </div>
        ) : null}
        <div ref={endRef} />
      </div>
      <div className="flex flex-col gap-gutter-sm lg:pt-gutter-md lg:border-t border-outline-variant/40">
        {disabledReason ? (
          <p className="font-body text-body-sm text-warning">{disabledReason}</p>
        ) : null}
        <div
          role="group"
          aria-label="추천 질문"
          className="flex flex-wrap items-center gap-gutter-xs"
        >
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              disabled={disabled || isSending}
              onClick={() => fillDraft(suggestion)}
              className="inline-flex items-center max-lg:min-h-10 px-gutter-sm lg:px-gutter-md py-gutter-xs rounded-full lg:rounded-sm bg-surface-container text-on-surface hover:bg-surface-container-high font-label text-label-md transition-colors disabled:opacity-50"
            >
              {suggestion}
            </button>
          ))}
        </div>
        <form
          onSubmit={sendMessage}
          className="flex items-center gap-gutter-sm max-lg:fixed max-lg:bottom-16 max-lg:inset-x-0 max-lg:z-20 max-lg:px-mobile-margin max-lg:py-gutter-sm max-lg:bg-surface-container-lowest max-lg:border-t border-outline-variant/60"
        >
          <input
            ref={inputRef}
            type="text"
            disabled={disabled || isSending}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={placeholder}
            aria-label="질문 입력"
            className="flex-1 min-w-0 px-gutter-md py-gutter-sm min-h-10 rounded-full lg:rounded-md bg-surface-container-low border border-outline-variant/60 lg:border-0 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:ring-2 focus:ring-primary/40 disabled:opacity-60"
          />
          <Button
            type="submit"
            disabled={disabled || isSending || !draft.trim()}
            className="gap-gutter-xs shrink-0 max-lg:w-10 max-lg:px-0 max-lg:rounded-full"
          >
            <Icon name="send" className="text-[18px]" />
            <span className="max-lg:sr-only">보내기</span>
          </Button>
        </form>
      </div>
    </section>
  );
}

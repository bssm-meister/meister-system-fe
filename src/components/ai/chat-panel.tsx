"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

type ChatPanelProps = {
  label: string;
  placeholder: string;
  suggestions: string[];
  /** 처음부터 보이는 대화 */
  children: React.ReactNode;
};

export function UserMessage({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[85%] lg:max-w-lg rounded-md lg:rounded-lg bg-primary-container text-on-primary-container px-gutter-md py-gutter-sm">
        <p className="font-body text-body-md text-pretty">{children}</p>
      </div>
    </div>
  );
}

/** AI의 답변. 글과 카드를 함께 담는다. */
export function AssistantMessage({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-gutter-sm">
      <div className="w-8 h-8 rounded-sm lg:rounded-md bg-serenity/30 text-on-serenity dark:text-serenity flex items-center justify-center shrink-0 mt-0.5">
        <Icon name="smart_toy" className="text-[18px]" />
      </div>
      <div className="min-w-0 max-lg:flex-1 lg:max-w-xl rounded-md lg:rounded-lg bg-surface-container-low text-on-surface p-gutter-md flex flex-col gap-gutter-sm lg:gap-gutter-md">
        {children}
      </div>
    </div>
  );
}

/** 상담 대화. 모바일에서는 입력창이 하단 탭 위에 붙어 있어 화면 아래쪽에 여백이 더 필요하다. */
export function ChatPanel({ label, placeholder, suggestions, children }: ChatPanelProps) {
  const [messages, setMessages] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function fillDraft(text: string) {
    setDraft(text);
    inputRef.current?.focus();
  }

  function sendMessage(event: React.FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setMessages((current) => [...current, text]);
    setDraft("");
  }

  return (
    <section
      aria-label={label}
      className="flex-1 lg:bg-surface-container-lowest lg:rounded-lg lg:p-gutter-lg flex flex-col lg:justify-between gap-gutter-md lg:gap-gutter-lg"
    >
      <div role="log" className="flex flex-col gap-gutter-md lg:gap-gutter-lg">
        {children}
        {messages.map((message, index) => (
          <UserMessage key={index}>{message}</UserMessage>
        ))}
      </div>
      <div className="flex flex-col gap-gutter-sm lg:pt-gutter-md lg:border-t border-outline-variant/40">
        <div
          role="group"
          aria-label="추천 질문"
          className="flex flex-wrap items-center gap-gutter-xs"
        >
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => fillDraft(suggestion)}
              className="inline-flex items-center px-gutter-sm lg:px-gutter-md py-gutter-xs rounded-full lg:rounded-sm bg-surface-container text-on-surface hover:bg-surface-container-high font-label text-label-md transition-colors duration-state-change"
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
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={placeholder}
            aria-label="질문 입력"
            className="flex-1 min-w-0 px-gutter-md py-gutter-sm min-h-10 rounded-full lg:rounded-md bg-surface-container-low border border-outline-variant/60 lg:border-0 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:ring-2 focus:ring-primary/40"
          />
          <Button
            type="submit"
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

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
      <div className="max-w-lg rounded-lg bg-primary-container text-on-primary-container px-gutter-md py-gutter-sm">
        <p className="font-body text-body-md text-pretty">{children}</p>
      </div>
    </div>
  );
}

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
      className="flex-1 bg-surface-container-lowest rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-lg"
    >
      <div role="log" className="flex flex-col gap-gutter-lg">
        {children}
        {messages.map((message, index) => (
          <UserMessage key={index}>{message}</UserMessage>
        ))}
      </div>
      <div className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-outline-variant/40">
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
              className="inline-flex items-center px-gutter-md py-gutter-xs rounded-sm bg-surface-container text-on-surface hover:bg-surface-container-high font-label text-label-md transition-colors duration-state-change"
            >
              {suggestion}
            </button>
          ))}
        </div>
        <form onSubmit={sendMessage} className="flex items-center gap-gutter-sm">
          <input
            ref={inputRef}
            type="text"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={placeholder}
            aria-label="질문 입력"
            className="flex-1 px-gutter-md py-gutter-sm min-h-10 rounded-md bg-surface-container-low border-0 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:ring-2 focus:ring-primary/40"
          />
          <Button variant="primary" size="md" type="submit" className="gap-gutter-xs shrink-0">
            <Icon name="send" className="text-[18px]" />
            보내기
          </Button>
        </form>
      </div>
    </section>
  );
}

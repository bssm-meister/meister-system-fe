"use client";

import { useEffect, useState } from "react";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import {
  LEGAL_DOCUMENTS,
  LEGAL_HISTORY_URL,
  TERMS_ARTICLES,
  type LegalKind,
} from "@/components/legal/legal-documents";
import { MarkdownDoc } from "@/components/legal/markdown-doc";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

type TermsDialogData = {
  type?: LegalKind;
};

function PrivacyDocument() {
  const [markdown, setMarkdown] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    fetch("/legal/privacy.md")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      })
      .then((text) => {
        if (active) setMarkdown(text);
      })
      .catch(() => {
        if (active) setLoadFailed(true);
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  if (markdown) return <MarkdownDoc markdown={markdown} compact />;

  if (loadFailed) {
    return (
      <div role="alert" className="flex flex-col items-center gap-gutter-sm py-gutter-md">
        <p className="font-body text-body-sm text-error text-center">
          개인정보처리방침을 불러오지 못했습니다.
        </p>
        <Button
          variant="secondary"
          size="compact"
          onClick={() => {
            setLoadFailed(false);
            setAttempt((prev) => prev + 1);
          }}
        >
          다시 시도
        </Button>
      </div>
    );
  }

  return (
    <p className="font-body text-body-sm text-on-surface-variant py-gutter-md text-center">
      문서를 불러오는 중입니다...
    </p>
  );
}

export default function TermsViewDialog() {
  const { type = "terms" } = useDialogData<TermsDialogData>({ type: "terms" });
  const { title, effectiveDate } = LEGAL_DOCUMENTS[type];

  return (
    <DialogFrame
      padded={false}
      labelledBy="dialog-terms-title"
      className="max-w-[720px] bg-surface-container-low!"
    >
      <header className="px-gutter-lg pt-gutter-lg pb-gutter-md border-b border-outline-variant/50 flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-1 min-w-0">
          <h2 id="dialog-terms-title" className="font-title text-title-lg text-on-surface">
            {title}
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
            시행일 {effectiveDate}
          </p>
        </div>
        <DialogCloseButton
          aria-label="닫기"
          className="w-10 h-10 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary shrink-0"
        >
          <Icon name="close" className="text-[20px]" />
        </DialogCloseButton>
      </header>
      <div className="max-h-[480px] overflow-y-auto px-gutter-lg py-gutter-md flex flex-col gap-gutter-md bg-surface-container-lowest">
        {type === "privacy" ? (
          <PrivacyDocument />
        ) : (
          TERMS_ARTICLES.map((article, idx) => (
            <div key={article.id} className="flex flex-col gap-gutter-md">
              {idx > 0 ? <hr className="border-outline-variant/40" /> : null}
              <section className="flex flex-col gap-1">
                <h3 className="font-title text-title-md text-on-surface">{article.title}</h3>
                <p className="font-body text-body-md text-on-surface-variant leading-relaxed">
                  {article.text}
                </p>
              </section>
            </div>
          ))
        )}
      </div>
      <footer className="px-gutter-lg py-gutter-md border-t border-outline-variant/50 flex items-center justify-between gap-gutter-sm">
        <a
          href={LEGAL_HISTORY_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-gutter-xs min-h-10 font-label text-label-md text-primary hover:underline"
        >
          <Icon name="history" className="text-[16px]" />
          개정 이력 보기
        </a>
        <Button variant="primary" size="md" pill closesDialog>
          닫기
        </Button>
      </footer>
    </DialogFrame>
  );
}

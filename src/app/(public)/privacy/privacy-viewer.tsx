"use client";

import { extractMarkdownToc, MarkdownDoc } from "@/components/legal/markdown-doc";
import { TableOfContents } from "@/components/legal/table-of-contents";
import { Icon } from "@/components/ui/icon";

const HISTORY_REPO_URL = "https://github.com/bssm-meister/Privacy-ToS";

export function PrivacyViewer({ markdown }: { markdown: string }) {
  const toc = extractMarkdownToc(markdown);
  const effectiveMatch = markdown.match(/시행일:\s*([^\n]+)/);
  const effectiveDate = effectiveMatch?.[1]?.trim() ?? "2027년 1월 1일(예정)";

  return (
    <main className="flex-1 w-full max-w-[1040px] mx-auto px-mobile-margin py-gutter-lg lg:px-page-margin lg:py-gutter-xl">
      <div className="flex items-start gap-gutter-xl">
        <aside className="w-60 shrink-0 sticky top-24 rounded-md bg-surface-container-low p-gutter-md flex flex-col gap-gutter-xs max-lg:hidden">
          <span className="font-label text-label-md text-on-surface-variant px-2 pb-1">목차</span>
          {toc.length > 0 ? (
            <TableOfContents items={toc} />
          ) : (
            <p className="font-body text-body-sm text-on-surface-variant px-2">목차 없음</p>
          )}
        </aside>
        <article className="w-[720px] max-w-full flex flex-col gap-gutter-lg max-lg:mx-auto">
          <header className="pb-gutter-md lg:pb-gutter-lg border-b border-outline-variant/50 flex flex-col gap-gutter-sm">
            <div className="flex flex-col gap-gutter-sm lg:flex-row lg:items-center lg:justify-between">
              <h1 className="font-headline text-headline-lg text-on-surface">개인정보처리방침</h1>
              <a
                href={HISTORY_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-gutter-xs self-start lg:self-auto px-gutter-sm py-1.5 rounded-sm border border-outline-variant/60 bg-surface-container-lowest font-label text-label-md text-primary hover:bg-primary-soft transition-colors"
              >
                <Icon name="history" className="text-[16px]" />
                개정 이력 보기
              </a>
            </div>
            <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
              시행일 {effectiveDate}
            </p>
          </header>
          {toc.length > 0 ? (
            <details className="group rounded-md bg-surface-container-low border border-outline-variant/50 lg:hidden">
              <summary className="px-gutter-md py-gutter-sm flex items-center justify-between cursor-pointer list-none rounded-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary [&::-webkit-details-marker]:hidden">
                <span className="font-title text-title-md text-on-surface">목차 보기</span>
                <Icon
                  name="expand_more"
                  className="text-[20px] text-on-surface-variant transition-transform duration-state-change group-open:rotate-180"
                />
              </summary>
              <div className="px-gutter-sm pb-gutter-sm pt-gutter-xs border-t border-outline-variant/40">
                <TableOfContents items={toc} />
              </div>
            </details>
          ) : null}
          <MarkdownDoc markdown={markdown} />
        </article>
      </div>
    </main>
  );
}

import { LEGAL_DOCUMENTS, LEGAL_HISTORY_URL, TERMS_ARTICLES } from "@/components/legal/legal-documents";
import { TableOfContents } from "@/components/legal/table-of-contents";
import { Icon } from "@/components/ui/icon";

const { title, effectiveDate } = LEGAL_DOCUMENTS.terms;
const toc = TERMS_ARTICLES.map(({ id, label }) => ({ id, label }));

export function TermsViewer() {
  return (
    <main className="flex-1 w-full max-w-[1040px] mx-auto px-mobile-margin py-gutter-lg lg:px-page-margin lg:py-gutter-xl">
      <div className="flex items-start gap-gutter-xl">
        <aside className="w-60 shrink-0 sticky top-24 rounded-md bg-surface-container-low p-gutter-md flex flex-col gap-gutter-xs max-lg:hidden">
          <span className="font-label text-label-md text-on-surface-variant px-2 pb-1">목차</span>
          <TableOfContents items={toc} />
        </aside>
        <article className="w-[720px] max-w-full flex flex-col gap-gutter-lg max-lg:mx-auto">
          <header className="pb-gutter-md lg:pb-gutter-lg border-b border-outline-variant/50 flex flex-col gap-gutter-sm">
            <div className="flex flex-col gap-gutter-sm lg:flex-row lg:items-center lg:justify-between">
              <h1 className="font-headline text-headline-lg text-on-surface">{title}</h1>
              <a
                href={LEGAL_HISTORY_URL}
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
          <div className="flex flex-col gap-gutter-lg divide-y divide-outline-variant/40 [&>*+*]:pt-gutter-lg">
            {TERMS_ARTICLES.map((article) => (
              <section
                key={article.id}
                id={article.id}
                className="flex flex-col gap-gutter-sm scroll-mt-14 lg:scroll-mt-16"
              >
                <h2 className="font-title text-title-lg text-on-surface">{article.title}</h2>
                <p className="font-body text-body-md lg:text-body-lg leading-relaxed! text-on-surface-variant lg:text-on-surface tabular-nums">
                  {article.text}
                </p>
              </section>
            ))}
          </div>
        </article>
      </div>
    </main>
  );
}

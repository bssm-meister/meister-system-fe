import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type MarkdownTocItem = {
  id: string;
  label: string;
};

type Block =
  | { type: "heading"; level: 1 | 2 | 3; text: string; id: string }
  | { type: "paragraph"; text: string }
  | { type: "table"; headers: string[]; rows: string[][] }
  | { type: "list"; ordered: boolean; items: { text: string; children: string[] }[] };

function slugifyHeading(text: string, index: number): string {
  const match = text.match(/^제(\d+)조/);
  if (match) return `art-${match[1]}`;
  return `sec-${index}`;
}

function parseTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  return /^\|?[\s:-]+\|[\s|:-]*$/.test(trimmed) && trimmed.includes("-");
}

function parseBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let headingIdx = 0;
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const line = raw.trim();

    if (!line) {
      i += 1;
      continue;
    }

    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      headingIdx += 1;
      const level = headingMatch[1].length as 1 | 2 | 3;
      const text = headingMatch[2].trim();
      blocks.push({ type: "heading", level, text, id: slugifyHeading(text, headingIdx) });
      i += 1;
      continue;
    }

    if (line.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = parseTableRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length) {
        const rowLine = lines[i].trim();
        if (!rowLine || !rowLine.includes("|")) break;
        rows.push(parseTableRow(rowLine));
        i += 1;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    const orderedMatch = line.match(/^\d+\.\s+(.+)$/);
    const unorderedMatch = line.match(/^-\s+(.+)$/);
    if (orderedMatch || unorderedMatch) {
      const ordered = Boolean(orderedMatch);
      const items: { text: string; children: string[] }[] = [];
      while (i < lines.length) {
        const curRaw = lines[i];
        const curTrim = curRaw.trim();
        if (!curTrim) break;
        const isIndented = /^(?:\s{2,}|\t+)(?:-|\d+\.)\s+(.+)$/.exec(curRaw);
        if (isIndented && items.length > 0) {
          items[items.length - 1].children.push(isIndented[1].trim());
          i += 1;
          continue;
        }
        const m = ordered ? curTrim.match(/^\d+\.\s+(.+)$/) : curTrim.match(/^-\s+(.+)$/);
        if (!m) break;
        items.push({ text: m[1].trim(), children: [] });
        i += 1;
      }
      blocks.push({ type: "list", ordered, items });
      continue;
    }

    const paraLines: string[] = [line];
    i += 1;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (
        !next ||
        /^#{1,3}\s+/.test(next) ||
        /^(?:-|\d+\.)\s+/.test(next) ||
        (next.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
      ) {
        break;
      }
      paraLines.push(next);
      i += 1;
    }
    blocks.push({ type: "paragraph", text: paraLines.join(" ") });
  }

  return blocks;
}

function renderInline(text: string): ReactNode[] {
  const tokens: ReactNode[] = [];
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|\[([^\]]+)\]\((https?:\/\/[^)\s]+)\))/g;
  let lastIndex = 0;
  let key = 0;

  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      tokens.push(text.slice(lastIndex, start));
    }
    const token = match[0];
    if (token.startsWith("`") && token.endsWith("`")) {
      tokens.push(
        <code
          key={key++}
          className="px-1 py-0.5 rounded-xs bg-surface-container font-mono text-mono-sm text-on-surface"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      tokens.push(
        <strong key={key++} className="font-semibold text-on-surface">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (match[2] && match[3]) {
      tokens.push(
        <a
          key={key++}
          href={match[3]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary underline underline-offset-2 hover:text-primary/80 break-all"
        >
          {match[2]}
        </a>,
      );
    }
    lastIndex = start + token.length;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

export function extractMarkdownToc(markdown: string): MarkdownTocItem[] {
  return parseBlocks(markdown)
    .filter((b): b is Extract<Block, { type: "heading" }> => b.type === "heading" && b.level === 2)
    .map(({ id, text }) => ({ id, label: text }));
}

export function MarkdownDoc({
  markdown,
  compact = false,
  className,
}: {
  markdown: string;
  compact?: boolean;
  className?: string;
}) {
  const blocks = parseBlocks(markdown);

  return (
    <div className={cn("flex flex-col", compact ? "gap-gutter-sm" : "gap-gutter-md", className)}>
      {blocks.map((block, idx) => {
        if (block.type === "heading") {
          if (block.level === 1) {
            return compact ? null : (
              <h2 key={idx} className="sr-only">
                {block.text}
              </h2>
            );
          }
          if (block.level === 2) {
            return (
              <h2
                key={idx}
                id={block.id}
                className={cn(
                  "font-title text-on-surface scroll-mt-16",
                  compact
                    ? "text-title-md pt-gutter-sm border-t border-outline-variant/40 first:border-t-0 first:pt-0"
                    : "text-title-lg pt-gutter-md border-t border-outline-variant/40 first:border-t-0 first:pt-0",
                )}
              >
                {block.text}
              </h2>
            );
          }
          return (
            <h3
              key={idx}
              className="font-title text-title-sm md:text-title-md text-on-surface pt-gutter-xs"
            >
              {block.text}
            </h3>
          );
        }

        if (block.type === "paragraph") {
          return (
            <p
              key={idx}
              className={cn(
                "font-body leading-relaxed text-on-surface-variant tabular-nums",
                compact ? "text-body-sm" : "text-body-md lg:text-body-lg lg:text-on-surface",
              )}
            >
              {renderInline(block.text)}
            </p>
          );
        }

        if (block.type === "list") {
          const ListTag = block.ordered ? "ol" : "ul";
          return (
            <ListTag
              key={idx}
              className={cn(
                "flex flex-col gap-1.5 pl-5 font-body text-on-surface-variant leading-relaxed tabular-nums",
                block.ordered ? "list-decimal" : "list-disc",
                compact ? "text-body-sm" : "text-body-md lg:text-on-surface",
              )}
            >
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>
                  {renderInline(item.text)}
                  {item.children.length > 0 ? (
                    <ul className="list-disc pl-5 mt-1 flex flex-col gap-1 text-on-surface-variant">
                      {item.children.map((child, childIdx) => (
                        <li key={childIdx}>{renderInline(child)}</li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              ))}
            </ListTag>
          );
        }

        return (
          <div
            key={idx}
            role="region"
            aria-label={`표: ${block.headers.join(", ")}`}
            // 좁은 화면에서 옆으로 넘치면 키보드로도 밀어 볼 수 있어야 한다.
            tabIndex={0}
            className="overflow-x-auto rounded-md border border-outline-variant/50 bg-surface-container-lowest focus-visible:outline-2 outline-primary"
          >
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant/50 font-label text-label-md text-on-surface-variant">
                  {block.headers.map((header, hIdx) => (
                    <th key={hIdx} scope="col" className="px-gutter-sm md:px-gutter-md py-2.5 whitespace-nowrap">
                      {renderInline(header)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/40 font-body text-body-sm text-on-surface">
                {block.rows.map((row, rIdx) => (
                  <tr key={rIdx}>
                    {block.headers.map((_, cIdx) => (
                      <td key={cIdx} className="px-gutter-sm md:px-gutter-md py-2.5 align-top">
                        {renderInline(row[cIdx] ?? "")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}

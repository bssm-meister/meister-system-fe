"use client";

import { useCallback, useEffect, useState } from "react";
import { ErrorNotice } from "@/components/ui/error-notice";
import { Icon } from "@/components/ui/icon";
import { ApiError, criteriaApi } from "@/lib/api";
import { useLatestRequest } from "@/lib/hooks/use-latest-request";

/** 엑셀 업로드 화면들이 함께 쓰는 부품 */

/** 올릴 수 없는 파일이면 이유를, 괜찮으면 null을 돌려준다. 크기 제한이 없는 업로드는 maxMegabytes를 null로 넘긴다. */
export function checkXlsxFile(file: File, maxMegabytes: number | null = 2): string | null {
  if (!file.name.toLowerCase().endsWith(".xlsx")) {
    return "엑셀 파일(.xlsx)만 올릴 수 있습니다. 다른 형식이면 엑셀에서 .xlsx로 다시 저장해 주세요.";
  }
  if (maxMegabytes !== null && file.size > maxMegabytes * 1024 * 1024) {
    return `파일 크기는 ${maxMegabytes}MB 이하여야 합니다.`;
  }
  return null;
}

export type ImportItem = {
  id: string;
  label: string;
  /** 서버가 만점을 주지 않은 항목은 null */
  maxScore: number | null;
};

type ImportItemsState =
  | { status: "loading"; items: ImportItem[] }
  | { status: "ready"; items: ImportItem[] }
  | { status: "error"; items: ImportItem[]; message: string };

/** 점수를 넣을 평가 항목 목록. 항목은 학년마다 다르므로 학년을 알면 넘긴다. grade가 null이면 아직 불러오지 않는다. */
export function useImportItems(year: number, grade?: number | null) {
  const [state, setState] = useState<ImportItemsState>({ status: "loading", items: [] });
  const begin = useLatestRequest();

  const load = useCallback(async () => {
    const isCurrent = begin();
    setState({ status: "loading", items: [] });
    try {
      const tree = await criteriaApi.getTree({ year, grade: grade ?? undefined });
      if (!isCurrent()) return;
      const items = tree.areas.flatMap((area) =>
        (area.items ?? []).map((item): ImportItem => {
          const max = Number(item.max_score);
          const maxScore = max > 0 ? max : null;
          const details = [
            item.target_grade ? `${item.target_grade}학년` : null,
            maxScore ? `만점 ${maxScore}점` : null,
          ].filter(Boolean);
          return {
            id: String(item.item_id),
            label: `[${area.name}] ${item.name}${details.length > 0 ? ` (${details.join(" · ")})` : ""}`,
            maxScore,
          };
        }),
      );
      setState({ status: "ready", items });
    } catch (err) {
      if (!isCurrent()) return;
      setState({
        status: "error",
        items: [],
        message: err instanceof ApiError ? err.message : "평가 항목을 불러오지 못했습니다.",
      });
    }
  }, [begin, grade, year]);

  useEffect(() => {
    if (grade === null) return;
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [grade, load]);

  return { ...state, reload: () => void load() };
}

/** 점수를 넣을 평가 항목. 엉뚱한 항목에 넣지 않도록 처음에는 아무것도 고르지 않는다. */
export function ImportItemSelect({
  id,
  source,
  value,
  onChange,
}: {
  id: string;
  source: ReturnType<typeof useImportItems>;
  value: string;
  onChange: (item: ImportItem | null) => void;
}) {
  return (
    <div className="flex flex-col gap-gutter-xs">
      <label htmlFor={id} className="font-label text-label-md text-on-surface">
        점수를 넣을 평가 항목
      </label>
      {source.status === "error" ? (
        <ErrorNotice onRetry={source.reload}>{source.message}</ErrorNotice>
      ) : (
        <select
          id={id}
          value={value}
          disabled={source.items.length === 0}
          onChange={(event) =>
            onChange(source.items.find((item) => item.id === event.target.value) ?? null)
          }
          className="w-full min-w-0 min-h-11 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm disabled:bg-surface-container"
        >
          <option value="">
            {source.status === "loading"
              ? "평가 항목을 불러오는 중..."
              : source.items.length === 0
                ? "등록된 평가 항목이 없습니다"
                : "항목을 선택하세요"}
          </option>
          {source.items.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      )}
      {source.status === "ready" && source.items.length === 0 ? (
        <span className="font-body text-body-sm text-on-surface-variant">
          인증 기준 화면에서 평가 항목을 먼저 만들어 주세요.
        </span>
      ) : null}
    </div>
  );
}

/** 처리하지 못한 줄과 이유 */
export function ImportErrorTable({
  subject,
  rows,
}: {
  /** 첫 열 제목 */
  subject: string;
  rows: Array<{ name: string; reason: string }>;
}) {
  const headClass =
    "px-gutter-md py-gutter-xs font-label text-label-md text-on-surface-variant whitespace-nowrap";
  return (
    <div className="shrink-0 rounded-md bg-surface-container-lowest border border-outline-variant/40 max-h-60 overflow-auto">
      <table className="w-full border-collapse text-left">
        <thead className="sticky top-0 bg-surface-container-low border-b border-outline-variant/40">
          <tr>
            <th scope="col" className={headClass}>
              {subject}
            </th>
            <th scope="col" className={headClass}>
              이유
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-outline-variant/30">
          {rows.map((row, index) => (
            <tr key={index}>
              <td className="px-gutter-md py-gutter-sm font-body text-body-sm tabular-nums whitespace-nowrap">
                {row.name}
              </td>
              <td className="px-gutter-md py-gutter-sm font-body text-body-sm text-error">
                {row.reason}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** 파일의 학년도와 고른 학년도가 다를 때 사용자가 직접 확인해야 넘어갈 수 있다. */
export function YearMismatchCheck({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <div
      role="alert"
      className="rounded-md bg-warning-container text-on-warning-container px-gutter-md py-gutter-sm flex flex-col gap-gutter-xs font-body text-body-sm"
    >
      <span className="flex items-start gap-gutter-sm">
        <Icon name="warning" className="text-[18px] shrink-0 mt-0.5" />
        <span className="min-w-0">{children}</span>
      </span>
      <label className="inline-flex items-center gap-gutter-sm min-h-10 cursor-pointer">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          className="rounded-xs border-outline-variant accent-primary"
        />
        학년도가 다른 것을 확인했고, 그대로 반영합니다.
      </label>
    </div>
  );
}

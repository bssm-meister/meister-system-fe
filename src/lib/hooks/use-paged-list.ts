import { useState } from "react";

/**
 * 다 받아 둔 목록을 size개씩 나눠 보인다.
 * filterKey(고른 조건)가 바뀌면 첫 페이지로 돌아가고, 목록이 줄면 마지막 페이지에 맞춘다.
 */
export function usePagedList<T>(items: T[], filterKey: string, size = 50) {
  const [state, setState] = useState({ filterKey, page: 1 });
  const totalPages = Math.max(1, Math.ceil(items.length / size));
  const page = state.filterKey === filterKey ? Math.min(state.page, totalPages) : 1;
  const start = (page - 1) * size;
  const rows = items.slice(start, start + size);

  return {
    rows,
    page,
    totalPages,
    setPage: (next: number) => setState({ filterKey, page: next }),
    /** 예: 51–100번째. 한 페이지에 다 들어가면 null */
    range: totalPages > 1 ? `${start + 1}–${start + rows.length}번째` : null,
  };
}

export type PagedItems<T> = {
  items: T[];
  /** 서버가 알려 준 전체 개수. 모르면 받은 개수 */
  total: number;
  /** 최대 페이지 수를 넘어 일부만 가져왔는지 */
  truncated: boolean;
};

type FetchAllOptions<T> = {
  /** 같은 항목을 가려내는 값 */
  key: (item: T) => string | number;
  size?: number;
  maxPages?: number;
};

/**
 * 페이지로 나뉜 목록을 끝까지 가져온다.
 * 화면이 받은 목록으로 개수를 세거나 검색할 때 앞쪽 100건만 보고 답하지 않게 한다.
 */
export async function fetchAllPages<T>(
  load: (page: number, size: number) => Promise<{ items: T[]; total?: number | null }>,
  { key, size = 100, maxPages = 50 }: FetchAllOptions<T>,
): Promise<PagedItems<T>> {
  const byKey = new Map<string | number, T>();
  let total: number | null = null;

  for (let page = 1; page <= maxPages; page += 1) {
    const res = await load(page, size);
    const before = byKey.size;
    for (const item of res.items) byKey.set(key(item), item);
    if (typeof res.total === "number" && Number.isFinite(res.total)) total = res.total;

    // 새 항목이 없으면 서버가 page를 무시하고 같은 목록을 돌려준 것이므로 멈춘다.
    const isLast =
      byKey.size === before ||
      (total !== null ? byKey.size >= total : res.items.length < size);
    if (isLast) {
      return { items: [...byKey.values()], total: Math.max(total ?? 0, byKey.size), truncated: false };
    }
  }

  return { items: [...byKey.values()], total: Math.max(total ?? 0, byKey.size), truncated: true };
}

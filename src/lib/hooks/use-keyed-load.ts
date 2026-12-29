import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api";
import { useLatestRequest } from "@/lib/hooks/use-latest-request";

type LoadState<T> = { key: string; data: T | null; error: string | null };

export type KeyedLoad<T> = {
  /** 지금 key의 내용. 아직 받지 못했거나 처음부터 실패했으면 null */
  data: T | null;
  /** 내용이 있는데 오류도 있으면 새로 고치기에 실패한 것이다. */
  error: string | null;
  isLoading: boolean;
  reload: () => void;
};

/**
 * key(학년도, 증빙 번호 등)에 해당하는 내용을 불러온다.
 * key가 바뀌면 이전 key의 내용은 보이지 않고, 늦게 도착한 이전 응답은 버린다.
 */
export function useKeyedLoad<T extends object>(
  key: string,
  load: () => Promise<T>,
): KeyedLoad<T> {
  const begin = useLatestRequest();
  const [state, setState] = useState<LoadState<T> | null>(null);
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  }, [load]);

  const run = useCallback(async () => {
    const isCurrent = begin();
    try {
      const data = await loadRef.current();
      if (isCurrent()) setState({ key, data, error: null });
    } catch (err) {
      if (!isCurrent()) return;
      const error =
        err instanceof ApiError
          ? err.message
          : "내용을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.";
      setState((prev) => ({ key, data: prev?.key === key ? prev.data : null, error }));
    }
  }, [begin, key]);

  useEffect(() => {
    void run();
  }, [run]);

  const reload = useCallback(() => {
    // 보이던 내용이 있으면 새 내용이 올 때까지 그대로 둔다.
    setState((prev) => (prev?.data ? prev : null));
    void run();
  }, [run]);

  const current = state?.key === key ? state : null;
  return {
    data: current?.data ?? null,
    error: current?.error ?? null,
    isLoading: current === null,
    reload,
  };
}

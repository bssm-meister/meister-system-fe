import { useCallback, useRef } from "react";

/**
 * 조건이 빠르게 바뀔 때 늦게 도착한 이전 응답을 버리기 위한 표식.
 *
 *   const begin = useLatestRequest();
 *   const isCurrent = begin();
 *   const res = await load();
 *   if (!isCurrent()) return;
 */
export function useLatestRequest() {
  const latest = useRef(0);
  return useCallback(() => {
    latest.current += 1;
    const id = latest.current;
    return () => latest.current === id;
  }, []);
}

"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useAuth } from "@/lib/api/auth-store";
import { notificationsApi } from "@/lib/api/endpoints/auth";
import { useDataChanged } from "@/lib/data-events";
import { useLatestRequest } from "@/lib/hooks/use-latest-request";

const REFRESH_INTERVAL_MS = 60_000;

const UnreadCountContext = createContext(0);

/** 상단바와 모바일 상단바가 같이 쓰는 읽지 않은 알림 수 */
export function useUnreadCount() {
  return useContext(UnreadCountContext);
}

export function UnreadCountProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [count, setCount] = useState(0);
  const begin = useLatestRequest();
  const canFetch = user !== null && !user.must_change_password;

  const load = useCallback(async () => {
    const isCurrent = begin();
    try {
      const { unread_count } = await notificationsApi.unreadCount();
      if (isCurrent()) setCount(unread_count);
    } catch {
      // 개수를 못 받아도 화면 사용에는 지장이 없으므로 마지막 값을 둔다.
    }
  }, [begin]);

  useDataChanged("notifications", () => void load());

  useEffect(() => {
    if (!canFetch) return;
    const refresh = () => {
      if (document.visibilityState === "visible") void load();
    };
    refresh();
    const timer = window.setInterval(refresh, REFRESH_INTERVAL_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [canFetch, load]);

  return <UnreadCountContext value={canFetch ? count : 0}>{children}</UnreadCountContext>;
}

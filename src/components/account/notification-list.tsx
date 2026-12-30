"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useUnreadCount } from "@/components/shell/unread-count";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import {
  ApiError,
  notificationsApi,
  type NotificationCategory,
  type NotificationItem,
} from "@/lib/api";
import { cn } from "@/lib/cn";
import { notifyDataChanged } from "@/lib/data-events";
import { useLatestRequest } from "@/lib/hooks/use-latest-request";
import { roles, type Role } from "@/lib/roles";

const categoryMeta: Record<
  NotificationCategory,
  { icon: string; tone: "info" | "error" | "success" | "warning" }
> = {
  DEMERIT_ALERT: { icon: "report", tone: "error" },
  SUBMISSION_REVIEW: { icon: "fact_check", tone: "info" },
  APPEAL: { icon: "gavel", tone: "warning" },
  VOLUNTEER: { icon: "volunteer_activism", tone: "success" },
  PROMOTION: { icon: "school", tone: "warning" },
  SYSTEM: { icon: "notifications", tone: "info" },
};

/** 알림을 받고 확인할 화면. 역할 홈 아래의 이름이다. */
const categorySection: Partial<Record<NotificationCategory, string>> = {
  DEMERIT_ALERT: "points",
  SUBMISSION_REVIEW: "evidence",
  APPEAL: "evidence",
  VOLUNTEER: "volunteer",
  PROMOTION: "promotion",
};

/** 알림과 이어진 메뉴. 그 역할에 없는 메뉴면 undefined다. */
function relatedNav(role: Role, category: NotificationCategory) {
  const section = categorySection[category];
  const { nav, home } = roles[role];
  return section ? nav.find(({ href }) => href === `${home}/${section}`) : undefined;
}

const noticeTones = {
  info: "bg-info-container text-info",
  error: "bg-error-container text-error",
  success: "bg-success-container text-success",
  warning: "bg-warning-container text-warning",
};

const noticeAction =
  "px-gutter-xs min-h-10 font-label text-label-md text-primary hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary rounded-xs";

const PAGE_SIZE = 10;

function formatNotificationTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("ko-KR", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

type NotificationListProps = {
  role: Role;
  /** 팝업에서 헤더를 따로 그릴 때 false로 둔다. */
  showHeader?: boolean;
  /** 화면에 보이는지. 다시 보이게 될 때마다 목록을 새로 받는다. */
  active?: boolean;
  /** 관련 화면 링크를 누를 때 팝업을 닫기 위한 콜백 */
  onNavigate?: () => void;
  /** 목록 로드가 끝났을 때 호출 */
  onLoaded?: () => void;
};

export function NotificationList({
  role,
  showHeader = true,
  active = true,
  onNavigate,
  onLoaded,
}: NotificationListProps) {
  const unreadCount = useUnreadCount();
  const seenCountRef = useRef(unreadCount);
  const hasListRef = useRef(false);
  const begin = useLatestRequest();

  const [items, setItems] = useState<NotificationItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "failed">("loading");
  const [actionError, setActionError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  /** 이미 보이던 목록이 있으면 새 내용이 올 때까지 그대로 둔다. */
  const loadFirstPage = useCallback(async () => {
    const isCurrent = begin();
    try {
      const res = await notificationsApi.list({ page: 1, size: PAGE_SIZE });
      if (!isCurrent()) return;
      const latest = res.data.items;
      setItems((prev) => {
        const ids = new Set(latest.map((item) => item.notification_id));
        const older = prev.filter((item) => !ids.has(item.notification_id));
        // 겹치는 알림이 없으면 사이에 빠진 알림이 있을 수 있어 처음부터 다시 보인다.
        return older.length < prev.length ? [...latest, ...older] : latest;
      });
      setTotal(res.data.total);
      setActionError(null);
      setLoadState("ready");
      hasListRef.current = true;
    } catch {
      if (!isCurrent()) return;
      if (hasListRef.current) setActionError("새 알림을 불러오지 못했습니다.");
      else setLoadState("failed");
    }
    onLoaded?.();
  }, [begin, onLoaded]);

  useEffect(() => {
    if (active) void Promise.resolve().then(loadFirstPage);
  }, [active, loadFirstPage]);

  // 목록을 보고 있을 때 새 알림이 오면 바로 나타나게 한다.
  useEffect(() => {
    const hasNew = unreadCount > seenCountRef.current;
    seenCountRef.current = unreadCount;
    if (active && hasNew) void Promise.resolve().then(loadFirstPage);
  }, [active, unreadCount, loadFirstPage]);

  async function handleLoadMore() {
    setLoadingMore(true);
    setActionError(null);
    try {
      const page = Math.floor(items.length / PAGE_SIZE) + 1;
      const res = await notificationsApi.list({ page, size: PAGE_SIZE });
      setTotal(res.data.total);
      setItems((prev) => {
        const known = new Set(prev.map((item) => item.notification_id));
        return [...prev, ...res.data.items.filter((item) => !known.has(item.notification_id))];
      });
    } catch (err: unknown) {
      setActionError(err instanceof ApiError ? err.message : "알림을 더 불러오지 못했습니다.");
    } finally {
      setLoadingMore(false);
    }
  }

  async function handleMarkRead(notificationId: number) {
    setActionError(null);
    try {
      await notificationsApi.markRead(notificationId);
      setItems((prev) =>
        prev.map((item) =>
          item.notification_id === notificationId ? { ...item, is_read: true } : item,
        ),
      );
      notifyDataChanged("notifications");
    } catch (err: unknown) {
      setActionError(err instanceof ApiError ? err.message : "읽음으로 표시하지 못했습니다.");
    }
  }

  async function handleMarkAllRead() {
    if (markingAll) return;
    setMarkingAll(true);
    setActionError(null);
    try {
      await notificationsApi.markAllRead();
      setItems((prev) => prev.map((item) => ({ ...item, is_read: true })));
      notifyDataChanged("notifications");
    } catch (err: unknown) {
      setActionError(err instanceof ApiError ? err.message : "모두 읽음으로 표시하지 못했습니다.");
    } finally {
      setMarkingAll(false);
    }
  }

  return (
    <div className="flex flex-col gap-gutter-sm lg:gap-gutter-md">
      {showHeader ? (
        <header className="flex items-center justify-between gap-gutter-sm pb-gutter-xs lg:pb-gutter-sm border-b border-outline-variant/40">
          <div className="flex items-center gap-gutter-xs">
            <h2
              id="notices-title"
              className="font-title text-title-md lg:text-title-lg text-on-surface"
            >
              알림
            </h2>
            {unreadCount > 0 ? (
              <span className="inline-flex items-center justify-center min-w-5 h-5 px-gutter-xs rounded-full bg-error text-on-error font-label text-label-md leading-none! tabular-nums">
                {unreadCount}
                <span className="sr-only">건 읽지 않음</span>
              </span>
            ) : null}
          </div>
          {unreadCount > 0 ? (
            <Button
              type="button"
              variant="text"
              size="sm"
              onClick={handleMarkAllRead}
              disabled={markingAll}
            >
              {markingAll ? "처리 중..." : "모두 읽음"}
            </Button>
          ) : null}
        </header>
      ) : unreadCount > 0 ? (
        <div className="flex items-center justify-between gap-gutter-sm">
          <span className="font-label text-label-md text-on-surface-variant tabular-nums">
            읽지 않은 알림 {unreadCount}건
          </span>
          <Button
            type="button"
            variant="text"
            size="sm"
            onClick={handleMarkAllRead}
            disabled={markingAll}
          >
            {markingAll ? "처리 중..." : "모두 읽음"}
          </Button>
        </div>
      ) : null}

      {actionError ? (
        <p role="alert" className="font-body text-body-sm text-error py-gutter-xs">
          {actionError}
        </p>
      ) : null}

      {loadState === "loading" ? (
        <p role="status" className="font-body text-body-sm text-on-surface-variant py-gutter-md">
          알림을 불러오고 있습니다.
        </p>
      ) : loadState === "failed" ? (
        <div role="alert" className="flex flex-col items-start gap-gutter-sm py-gutter-md">
          <p className="font-body text-body-sm text-error">알림을 불러오지 못했습니다.</p>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setLoadState("loading");
              void loadFirstPage();
            }}
          >
            다시 시도
          </Button>
        </div>
      ) : items.length === 0 ? (
        <p className="font-body text-body-sm text-on-surface-variant py-gutter-md">
          아직 받은 알림이 없습니다.
        </p>
      ) : (
        <ul className="divide-y divide-outline-variant/40 *:first:pt-0 *:last:pb-0">
          {items.map((item) => {
            const meta = categoryMeta[item.category] ?? categoryMeta.SYSTEM;
            const related = relatedNav(role, item.category);
            return (
              <li
                key={item.notification_id}
                className="py-gutter-sm lg:py-gutter-md flex items-start gap-gutter-sm"
              >
                <div
                  className={cn(
                    "w-9 h-9 rounded-sm lg:rounded-md flex items-center justify-center shrink-0 mt-0.5",
                    item.is_read
                      ? "bg-surface-container text-on-surface-variant"
                      : noticeTones[meta.tone],
                  )}
                >
                  <Icon name={meta.icon} className="text-[18px]" />
                </div>
                <div className="min-w-0 flex-1 flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span
                      className={cn(
                        "font-title text-label-lg lg:text-title-md text-pretty",
                        item.is_read ? "text-on-surface-variant" : "text-on-surface",
                      )}
                    >
                      {item.title}
                    </span>
                    <span className="font-label text-label-md text-on-surface-variant tabular-nums shrink-0">
                      {formatNotificationTime(item.created_at)}
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-on-surface-variant text-pretty tabular-nums">
                    {item.message}
                  </p>
                  {related || !item.is_read ? (
                    <div className="-ml-gutter-xs flex flex-wrap items-center gap-x-gutter-sm">
                      {related ? (
                        <Link
                          href={related.href}
                          onClick={() => {
                            if (!item.is_read) void handleMarkRead(item.notification_id);
                            onNavigate?.();
                          }}
                          className={cn(noticeAction, "inline-flex items-center")}
                        >
                          {related.label} 보기
                        </Link>
                      ) : null}
                      {!item.is_read ? (
                        <button
                          type="button"
                          onClick={() => void handleMarkRead(item.notification_id)}
                          className={noticeAction}
                        >
                          읽음 처리
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {loadState === "ready" && items.length < total ? (
        <Button
          variant="text"
          size="sm"
          onClick={() => void handleLoadMore()}
          disabled={loadingMore}
          className="self-center"
        >
          {loadingMore ? "불러오는 중..." : "이전 알림 더 보기"}
        </Button>
      ) : null}
    </div>
  );
}

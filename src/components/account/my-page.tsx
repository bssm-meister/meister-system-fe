"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ThemeSwitch } from "@/components/account/theme-switch";
import type { DialogId } from "@/components/dialogs/registry";
import { PageMain, PageTitle } from "@/components/shell/page-layout";
import { userInitials } from "@/components/shell/shell-user";
import { useUnreadCount } from "@/components/shell/unread-count";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import {
  ApiError,
  notificationsApi,
  useAuth,
  type NotificationCategory,
  type NotificationItem,
  type UserProfile,
} from "@/lib/api";
import { cn } from "@/lib/cn";
import { notifyDataChanged } from "@/lib/data-events";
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

const card =
  "bg-surface-container-lowest rounded-md lg:rounded-lg p-gutter-md lg:p-gutter-lg flex flex-col max-lg:border max-lg:border-outline-variant/60";

const roleLabelMap: Record<Role, string> = {
  student: "학생",
  teacher: "교사",
  admin: "관리자",
};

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

function buildChips(role: Role, user: UserProfile): string[] {
  const chips = [roleLabelMap[role]];
  if (role === "student") {
    if (user.grade && user.class_no && user.number) {
      chips.push(`${user.grade}학년 ${user.class_no}반 ${user.number}번`);
    } else if (user.grade && user.class_no) {
      chips.push(`${user.grade}학년 ${user.class_no}반`);
    }
  } else if (role === "teacher" && user.position) {
    chips.push(user.position);
  }
  return chips;
}

function buildAffiliation(role: Role, user: UserProfile): { label: string; value: string } | null {
  if (role === "student") {
    if (user.student_uid) {
      return { label: "학생 코드", value: user.student_uid };
    }
    return null;
  }
  if (role === "teacher") {
    if (user.grade && user.class_no) {
      return { label: "담당 학급", value: `${user.grade}학년 ${user.class_no}반` };
    }
    return { label: "담당 학급", value: "지정 없음" };
  }
  return null;
}

export function MyPage({ role }: { role: Role }) {
  const { user, logout } = useAuth();
  const unreadCount = useUnreadCount();

  const [items, setItems] = useState<NotificationItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "failed">("loading");
  const [actionError, setActionError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const loadFirstPage = useCallback(async () => {
    try {
      const res = await notificationsApi.list({ page: 1, size: PAGE_SIZE });
      setItems(res.data.items);
      setTotal(res.data.total);
      setLoadState("ready");
    } catch {
      setLoadState("failed");
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadFirstPage);
  }, [loadFirstPage]);

  // 목록이 늦게 채워져 브라우저의 #notifications 이동이 어긋나므로 다 불러온 뒤 맞춘다.
  useEffect(() => {
    if (loadState === "loading" || window.location.hash !== "#notifications") return;
    document.getElementById("notifications")?.scrollIntoView({ block: "start" });
  }, [loadState]);

  async function handleLoadMore() {
    setLoadingMore(true);
    setActionError(null);
    try {
      const page = Math.floor(items.length / PAGE_SIZE) + 1;
      const res = await notificationsApi.list({ page, size: PAGE_SIZE });
      setTotal(res.data.total);
      // 그사이 새 알림이 오면 앞 쪽과 겹칠 수 있다.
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

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
    }
  }

  if (!user) return null;
  const chips = buildChips(role, user);
  const affiliation = buildAffiliation(role, user);

  return (
    <PageMain>
      <PageTitle>마이페이지</PageTitle>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md lg:gap-gutter-lg items-start">
        <section
          aria-label="내 계정 정보"
          className={cn(card, "lg:col-span-7 gap-gutter-md lg:gap-gutter-lg")}
        >
          <header className="flex items-center gap-gutter-md pb-gutter-md lg:pb-gutter-lg border-b border-outline-variant/40">
            <div
              aria-hidden="true"
              className="w-14 h-14 lg:w-16 lg:h-16 rounded-full bg-primary text-on-primary flex items-center justify-center font-headline text-headline-md shrink-0"
            >
              {userInitials(user)}
            </div>
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <h2 className="font-headline text-title-lg lg:text-headline-md text-on-surface">
                {user.name}
              </h2>
              <div className="flex flex-wrap items-center gap-gutter-xs tabular-nums">
                {chips.map((chip, index) => (
                  <Badge key={chip} tone={index === 0 ? "serenity" : "plain"}>
                    {chip}
                  </Badge>
                ))}
              </div>
            </div>
          </header>
          <div className="divide-y divide-outline-variant/40 *:first:pt-0 *:last:pb-0">
            <Row label="아이디" value={user.id} />
            <Row
              label="이메일"
              value={user.email || "등록된 이메일 없음"}
              action={{ label: "이메일 변경", dialog: "email-change" }}
            />
            <Row
              label="비밀번호"
              value="변경하면 모든 기기에서 로그아웃됩니다"
              action={{ label: "비밀번호 변경", dialog: "password-change" }}
            />
            {affiliation ? <Row {...affiliation} /> : null}
            <Row label="다크 모드" value="어두운 화면으로 보기" control={<ThemeSwitch />} />
          </div>
          {/* 데스크톱은 사이드바에 로그아웃이 있다 */}
          <div className="pt-gutter-sm border-t border-outline-variant/40 flex justify-end lg:hidden">
            <Button
              type="button"
              variant="dangerText"
              size="compact"
              onClick={handleLogout}
              disabled={loggingOut}
              className="gap-gutter-xs"
            >
              <Icon name="logout" className="text-[18px]" />
              {loggingOut ? "로그아웃 중..." : "로그아웃"}
            </Button>
          </div>
        </section>
        <section
          id="notifications"
          aria-labelledby="notices-title"
          className={cn(card, "scroll-mt-[72px] lg:col-span-5 gap-gutter-sm lg:gap-gutter-md")}
        >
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
        </section>
      </div>
      <nav aria-label="약관" className="flex items-center gap-gutter-md">
        {[
          { href: "/terms", label: "이용약관" },
          { href: "/privacy", label: "개인정보처리방침" },
        ].map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            className="inline-flex items-center min-h-10 font-label text-label-md text-on-surface-variant hover:text-on-surface rounded-xs focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
          >
            {label}
          </Link>
        ))}
      </nav>
    </PageMain>
  );
}

function Row({
  label,
  value,
  action,
  control,
}: {
  label: string;
  value: string;
  action?: { label: string; dialog: DialogId };
  control?: React.ReactNode;
}) {
  return (
    <div className="py-gutter-sm lg:py-gutter-md flex items-center justify-between gap-gutter-sm">
      <dl
        className={cn(
          "min-w-0 flex-1 flex lg:flex-row lg:items-center lg:justify-start lg:gap-gutter-md",
          action || control ? "flex-col" : "items-center justify-between gap-gutter-sm",
        )}
      >
        <dt className="font-label text-label-md text-on-surface-variant lg:w-28 shrink-0">
          {label}
        </dt>
        <dd className="font-body text-body-md text-on-surface tabular-nums break-words min-w-0">{value}</dd>
      </dl>
      {action ? (
        <Button
          variant="text"
          size="sm"
          dialog={action.dialog}
          className="shrink-0 max-lg:rounded-full lg:px-gutter-md"
        >
          {action.label}
        </Button>
      ) : null}
      {control}
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ThemeSwitch } from "@/components/account/theme-switch";
import type { DialogId } from "@/components/dialogs/registry";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageMain, PageTitle } from "@/components/shell/page-layout";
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
import type { Role } from "@/lib/roles";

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

const noticeTones = {
  info: "bg-info-container text-info",
  error: "bg-error-container text-error",
  success: "bg-success-container text-success",
  warning: "bg-warning-container text-warning",
};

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

function buildChips(role: Role, user: UserProfile | null): string[] {
  const chips = [roleLabelMap[role]];
  if (!user) return chips;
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

function buildAffiliation(
  role: Role,
  user: UserProfile | null,
): { label: string; value: string } | null {
  if (!user) return null;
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
  const router = useRouter();
  const { user, isLoading, logout } = useAuth();

  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [notiLoading, setNotiLoading] = useState(true);
  const [notiError, setNotiError] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    void Promise.all([
      notificationsApi.list({ page: 1, size: 10 }),
      notificationsApi.unreadCount(),
    ])
      .then(([page, unread]) => {
        if (cancelled) return;
        setItems(page.data?.items ?? []);
        setUnreadCount(unread.unread_count ?? 0);
        setNotiError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setNotiError(err instanceof ApiError ? err.message : "알림을 불러오지 못했습니다.");
      })
      .finally(() => {
        if (!cancelled) setNotiLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  async function handleMarkRead(notificationId: number) {
    try {
      const updated = await notificationsApi.markRead(notificationId);
      setItems((prev) =>
        prev.map((item) =>
          item.notification_id === notificationId
            ? { ...item, is_read: true, read_at: updated.read_at }
            : item,
        ),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err: unknown) {
      setNotiError(err instanceof ApiError ? err.message : "알림 읽음 처리에 실패했습니다.");
    }
  }

  async function handleMarkAllRead() {
    if (markingAll || unreadCount === 0) return;
    setMarkingAll(true);
    setNotiError(null);
    try {
      await notificationsApi.markAllRead();
      const now = new Date().toISOString();
      setItems((prev) => prev.map((item) => ({ ...item, is_read: true, read_at: item.read_at ?? now })));
      setUnreadCount(0);
    } catch (err: unknown) {
      setNotiError(err instanceof ApiError ? err.message : "전체 읽음 처리에 실패했습니다.");
    } finally {
      setMarkingAll(false);
    }
  }

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      router.replace("/login");
    } finally {
      setLoggingOut(false);
    }
  }

  const chips = useMemo(() => buildChips(role, user), [role, user]);
  const affiliation = useMemo(() => buildAffiliation(role, user), [role, user]);
  const displayName = user?.name ?? (isLoading ? "불러오는 중..." : "-");
  const initials = user?.name ? user.name.slice(0, role === "student" ? 2 : 1) : roleLabelMap[role][0];

  return (
    <PageMain>
      <div className="flex flex-col gap-gutter-sm">
        <Breadcrumb items={[chips[0], "마이페이지"]} />
        <PageTitle>마이페이지</PageTitle>
      </div>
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
              {initials}
            </div>
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <h2 className="font-headline text-title-lg lg:text-headline-md text-on-surface">
                {displayName}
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
          <dl className="divide-y divide-outline-variant/40 *:first:pt-0 *:last:pb-0">
            <Row label="아이디" value={user?.id ?? "-"} />
            <Row
              label="이메일"
              value={user?.email ?? "-"}
              action={{ label: "이메일 변경", dialog: "email-change" }}
            />
            <Row
              label="비밀번호"
              value="보안 설정 · 주기적 변경 권장"
              action={{ label: "비밀번호 변경", dialog: "password-change" }}
            />
            {affiliation ? <Row {...affiliation} /> : null}
            <Row label="다크 모드" value="어두운 화면으로 보기" control={<ThemeSwitch />} />
          </dl>
          <div className="pt-gutter-sm border-t border-outline-variant/40 flex justify-end">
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
          aria-labelledby="notices-title"
          className={cn(card, "lg:col-span-5 gap-gutter-sm lg:gap-gutter-md")}
        >
          <header className="flex items-center justify-between gap-gutter-sm pb-gutter-xs lg:pb-gutter-sm border-b border-outline-variant/40">
            <div className="flex items-center gap-gutter-xs">
              <h2
                id="notices-title"
                className="font-title text-title-md lg:text-title-lg text-on-surface"
              >
                최근 알림
              </h2>
              <span className="inline-flex items-center justify-center min-w-5 h-5 px-gutter-xs rounded-full bg-error text-on-error font-label text-label-md leading-none! tabular-nums">
                {unreadCount}
                <span className="sr-only">건 읽지 않음</span>
              </span>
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
          {notiError ? (
            <p role="alert" className="font-body text-body-sm text-error py-gutter-xs">
              {notiError}
            </p>
          ) : null}
          {notiLoading ? (
            <p className="font-body text-body-sm text-on-surface-variant py-gutter-md">
              알림을 불러오는 중입니다...
            </p>
          ) : items.length === 0 ? (
            <p className="font-body text-body-sm text-on-surface-variant py-gutter-md">
              표시할 알림이 없습니다.
            </p>
          ) : (
            <ul className="divide-y divide-outline-variant/40 *:first:pt-0 *:last:pb-0">
              {items.map((item) => {
                const meta = categoryMeta[item.category] ?? categoryMeta.SYSTEM;
                return (
                  <li
                    key={item.notification_id}
                    className={cn(
                      "py-gutter-sm lg:py-gutter-md flex items-start gap-gutter-sm",
                      item.is_read && "opacity-65",
                    )}
                  >
                    <div
                      className={cn(
                        "w-9 h-9 rounded-sm lg:rounded-md flex items-center justify-center shrink-0 mt-0.5",
                        noticeTones[meta.tone],
                      )}
                    >
                      <Icon name={meta.icon} className="text-[18px]" />
                    </div>
                    <div className="min-w-0 flex-1 flex flex-col gap-gutter-xs">
                      <div className="flex items-center justify-between gap-gutter-sm">
                        <span className="font-title text-label-lg lg:text-title-md text-on-surface truncate">
                          {item.title}
                        </span>
                        <span className="font-label text-label-md text-on-surface-variant tabular-nums shrink-0">
                          {formatNotificationTime(item.created_at)}
                        </span>
                      </div>
                      <p className="font-body text-body-sm text-on-surface-variant text-pretty tabular-nums">
                        {item.message}
                      </p>
                      {!item.is_read ? (
                        <button
                          type="button"
                          onClick={() => void handleMarkRead(item.notification_id)}
                          className="self-start font-label text-label-md text-primary hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary rounded-xs"
                        >
                          읽음 처리
                        </button>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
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
      <div
        className={cn(
          "min-w-0 flex-1 flex lg:flex-row lg:items-center lg:justify-start lg:gap-gutter-md",
          action || control ? "flex-col" : "items-center justify-between gap-gutter-sm",
        )}
      >
        <dt className="font-label text-label-md text-on-surface-variant lg:w-28 shrink-0">
          {label}
        </dt>
        <dd className="font-body text-body-md text-on-surface tabular-nums truncate">{value}</dd>
      </div>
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

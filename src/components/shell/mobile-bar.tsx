"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import { useAuth } from "@/lib/api/auth-store";
import { roles, type Role } from "@/lib/roles";
import { PlainBar } from "./plain-bar";
import { formatShellUser, useUnreadNotificationCount } from "./use-shell-state";

export function MobileBar({ role }: { role: Role }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const unreadCount = useUnreadNotificationCount();
  const shellUser = formatShellUser(role, user);

  return (
    <MobileBarView
      role={role}
      pathname={pathname}
      userInitials={shellUser.initials}
      unreadCount={unreadCount}
    />
  );
}

/** 로그인한 화면의 모바일 상단바. 주소가 정해지기 전에는 pathname 없이 그린다. */
export function MobileBarView({
  role,
  pathname = "",
  userInitials,
  unreadCount = 0,
}: {
  role: Role;
  pathname?: string;
  userInitials?: string;
  unreadCount?: number;
}) {
  const { home, user, detail } = roles[role];
  const initials = userInitials ?? user.initials;
  const back =
    detail && pathname.startsWith(`${detail.parent}/`)
      ? { href: detail.parent, title: detail.title }
      : undefined;

  return (
    <PlainBar back={back} className="lg:hidden">
      <div className="flex items-center gap-gutter-xs shrink-0">
        <Link
          href={`${home}/mypage`}
          aria-label={unreadCount > 0 ? `새 알림 ${unreadCount}건` : "알림 없음"}
          className="relative w-10 h-10 inline-flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Icon name="notifications" className="text-[22px]" />
          {unreadCount > 0 ? (
            <span
              aria-hidden="true"
              className="absolute top-2 right-2 w-2 h-2 rounded-full bg-error"
            />
          ) : null}
        </Link>
        <Link
          href={`${home}/mypage`}
          aria-label="마이페이지"
          aria-current={pathname === `${home}/mypage` ? "page" : undefined}
          className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-label-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 aria-[current=page]:ring-2 aria-[current=page]:ring-serenity"
        >
          {initials}
        </Link>
      </div>
    </PlainBar>
  );
}

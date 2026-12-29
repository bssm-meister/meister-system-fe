"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";
import { useAcademicYear } from "@/lib/api/academic-year-context";
import { useAuth } from "@/lib/api/auth-store";
import { roles, type Role } from "@/lib/roles";
import { formatShellUser, useUnreadNotificationCount } from "./use-shell-state";

export function TopBar({ role }: { role: Role }) {
  const { user, logout } = useAuth();
  const { year, setYear, years } = useAcademicYear();
  const unreadCount = useUnreadNotificationCount();
  const router = useRouter();

  const shellUser = formatShellUser(role, user);
  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };

  return (
    <TopBarView
      role={role}
      scope={shellUser.scope}
      userName={shellUser.name}
      userCaption={shellUser.caption}
      userInitials={shellUser.initials}
      year={year}
      years={years}
      onYearChange={setYear}
      unreadCount={unreadCount}
      onLogout={handleLogout}
    />
  );
}

export function TopBarView({
  role,
  scope,
  userName,
  userCaption,
  userInitials,
  year,
  years,
  onYearChange,
  unreadCount = 0,
  onLogout,
}: {
  role: Role;
  scope?: string;
  userName?: string;
  userCaption?: string;
  userInitials?: string;
  year?: number;
  years?: number[];
  onYearChange?: (nextYear: number) => void;
  unreadCount?: number;
  onLogout?: () => void;
}) {
  const fallback = roles[role];
  const displayScope = scope ?? fallback.scope;
  const displayName = userName ?? fallback.user.name;
  const displayCaption = userCaption ?? fallback.user.caption;
  const displayInitials = userInitials ?? fallback.user.initials;
  const displayYear = year ?? 2026;
  const availableYears = years && years.length > 0 ? years : [displayYear];

  return (
    <header className="h-16 bg-surface-sunken border-b border-outline-variant/40 px-gutter-lg flex items-center justify-between gap-gutter-md shrink-0 max-lg:hidden">
      <div role="search" className="relative w-full max-w-md">
        <Icon
          name="search"
          className="text-[18px] text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2"
        />
        <input
          type="search"
          placeholder="메뉴 · 학생 · 증빙 검색"
          aria-label="메뉴 · 학생 · 증빙 검색"
          className="w-full pl-10 pr-gutter-md py-gutter-sm bg-surface-container-low border-0 rounded-md font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:ring-2 focus:ring-primary/40"
        />
      </div>
      <div className="flex items-center gap-gutter-sm shrink-0">
        {availableYears.length > 1 && onYearChange ? (
          <label className="inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-full bg-surface-container-lowest border border-outline-variant/50 font-label text-label-md tabular-nums">
            <Icon name="calendar_today" className="text-[16px] text-primary" />
            <span className="sr-only">학년도 선택</span>
            <select
              value={displayYear}
              onChange={(event) => onYearChange(Number(event.target.value))}
              aria-label="학년도 선택"
              className="bg-transparent border-0 p-0 pr-5 font-label text-label-md text-on-surface focus:ring-0 cursor-pointer"
            >
              {availableYears.map((item) => (
                <option key={item} value={item}>
                  {item} 학년도
                </option>
              ))}
            </select>
          </label>
        ) : (
          <Badge tone="plain" className="gap-gutter-xs tabular-nums">
            <Icon name="calendar_today" className="text-[16px] text-primary" />
            {displayYear} 학년도
          </Badge>
        )}
        <Badge tone="serenity">{displayScope}</Badge>
        <Link
          href={`${roles[role].home}/mypage`}
          aria-label={unreadCount > 0 ? `알림 ${unreadCount}건` : "알림 없음"}
          className="relative inline-flex items-center justify-center w-10 h-10 rounded-full text-on-surface-variant hover:bg-surface-container-low transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Icon name="notifications" className="text-[22px]" />
          {unreadCount > 0 ? (
            <span
              aria-hidden="true"
              className="absolute top-1 right-1 inline-flex items-center justify-center min-w-4 h-4 px-gutter-xs rounded-full bg-error text-on-error font-label text-label-md leading-none tabular-nums"
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          ) : null}
        </Link>
        <div className="flex items-center gap-gutter-sm pl-gutter-sm border-l border-outline-variant/40">
          <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-label-md">
            {displayInitials}
          </div>
          <div className="leading-tight">
            <div className="font-label text-label-lg">{displayName}</div>
            {displayCaption ? (
              <div className="font-label text-label-md text-on-surface-variant tabular-nums">
                {displayCaption}
              </div>
            ) : null}
          </div>
          {onLogout ? (
            <button
              type="button"
              onClick={onLogout}
              aria-label="로그아웃"
              title="로그아웃"
              className="ml-gutter-xs inline-flex items-center justify-center w-8 h-8 rounded-full text-on-surface-variant hover:bg-surface-container-low transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Icon name="logout" className="text-[18px]" />
            </button>
          ) : null}
        </div>
      </div>
    </header>
  );
}

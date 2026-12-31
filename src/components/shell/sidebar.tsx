"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { loadReviewQueue } from "@/app/teacher/evidence/submissions";
import { DialogButton } from "@/components/dialogs/dialog-button";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { useAcademicYear, useAuth } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useDataChanged } from "@/lib/data-events";
import { useLatestRequest } from "@/lib/hooks/use-latest-request";
import { isCurrentNav, roles, type NavItem, type Role } from "@/lib/roles";
import { LogoMark } from "./logo-mark";
import { Wordmark } from "./wordmark";

/** 메뉴 아래쪽에서 화면을 옮기지 않고 바로 실행하는 버튼 */
const actionClass =
  "flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-md font-label text-label-lg text-on-surface-variant hover:bg-surface-container-low transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary";

function NavLink({
  item,
  badge = 0,
  current,
}: {
  item: NavItem;
  badge?: number;
  current: boolean;
}) {
  return (
    <Link
      href={item.href}
      aria-current={current ? "page" : undefined}
      className={cn(
        "flex items-center justify-between px-gutter-md py-gutter-sm rounded-md font-label text-label-lg transition-colors duration-state-change",
        "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary",
        current
          ? "bg-serenity-soft text-on-serenity-soft"
          : "text-on-surface-variant hover:bg-surface-container-low",
      )}
    >
      <span className="flex items-center gap-gutter-sm">
        <Icon name={item.icon} className="text-[20px]" />
        {item.label}
      </span>
      {badge > 0 ? (
        <span className="px-gutter-sm py-gutter-xs rounded-sm bg-warning-container text-on-warning-container text-label-md tabular-nums">
          {badge}
          <span className="sr-only">건 대기</span>
        </span>
      ) : null}
    </Link>
  );
}

/** 교사가 심사할 증빙과 이의신청 수. 증빙 심사 화면이 보이는 목록과 같은 기준으로 센다. */
function useReviewCount(year: number, enabled: boolean): number {
  const begin = useLatestRequest();
  const [state, setState] = useState({ year, count: 0 });

  const load = useCallback(async () => {
    if (!enabled) return;
    const isCurrent = begin();
    // 메뉴 옆 숫자일 뿐이라 받지 못하면 알리지 않고 이전 값을 둔다.
    const queue = await loadReviewQueue(year).catch(() => null);
    if (queue && isCurrent()) {
      setState({ year, count: queue.pending.length + queue.appeals.length });
    }
  }, [begin, enabled, year]);

  useDataChanged("submissions", () => void load());
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    // 학생이 그 사이 낸 증빙은 다른 탭에 다녀왔을 때 반영한다.
    const refresh = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [load]);

  return state.year === year ? state.count : 0;
}

export function Sidebar({ role }: { role: Role }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { year } = useAcademicYear();
  const reviewCount = useReviewCount(
    year,
    role === "teacher" && Boolean(user) && !user?.must_change_password,
  );

  return (
    <SidebarView
      role={role}
      pathname={pathname}
      badges={{ "/teacher/evidence": reviewCount }}
      onLogout={() => void logout()}
    />
  );
}

/** 동적 경로에서는 주소가 정해지기 전에 pathname 없이 먼저 그린다. */
export function SidebarView({
  role,
  pathname = "",
  badges,
  onLogout,
}: {
  role: Role;
  pathname?: string;
  badges?: Record<string, number>;
  onLogout?: () => void;
}) {
  const { nav, cta, home } = roles[role];

  return (
    <aside className="sticky top-0 h-screen w-[248px] shrink-0 overflow-y-auto bg-surface-container-lowest border-r border-outline-variant/40 flex flex-col justify-between gap-gutter-lg p-gutter-md max-lg:hidden">
      <div className="flex flex-col gap-gutter-lg">
        <Link href={home} className="flex items-center gap-gutter-sm px-gutter-sm pt-gutter-xs">
          <LogoMark className="w-9 h-9" />
          <span className="min-w-0">
            <Wordmark className="text-[1.375rem]" />
            <span className="block mt-0.5 font-label text-label-md text-on-surface-variant">
              부산소프트웨어마이스터고
            </span>
          </span>
        </Link>
        {cta ? (
          <Button size="cta" dialog={cta.dialog} className="w-full gap-gutter-sm">
            <Icon name={cta.icon} className="text-[18px]" />
            {cta.label}
          </Button>
        ) : null}
        <nav aria-label="주 메뉴" className="flex flex-col gap-gutter-xs">
          {nav.map((item) => (
            <NavLink
              key={item.href}
              item={item}
              badge={badges?.[item.href]}
              current={isCurrentNav(item.href, pathname, home)}
            />
          ))}
        </nav>
      </div>
      <div className="pt-gutter-md border-t border-outline-variant/40 flex flex-col gap-gutter-xs">
        <DialogButton dialog="bug-report" className={actionClass}>
          <Icon name="chat" className="text-[20px]" />
          문의하기
        </DialogButton>
        <NavLink
          item={{ href: `${home}/help`, label: "도움말", icon: "help" }}
          current={pathname === `${home}/help`}
        />
        <NavLink
          item={{ href: `${home}/mypage`, label: "마이페이지", icon: "account_circle" }}
          current={pathname === `${home}/mypage`}
        />
        {onLogout ? (
          <button
            type="button"
            onClick={onLogout}
            className={actionClass}
          >
            <Icon name="logout" className="text-[20px]" />
            로그아웃
          </button>
        ) : null}
      </div>
    </aside>
  );
}

"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { useAuth } from "@/lib/api/auth-store";
import { cn } from "@/lib/cn";
import { isCurrentNav, roles, type NavItem, type Role } from "@/lib/roles";

function NavLink({ item, current }: { item: NavItem; current: boolean }) {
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
      {item.badge ? (
        <span className="px-gutter-sm py-gutter-xs rounded-sm bg-warning-container text-on-warning-container text-label-md tabular-nums">
          {item.badge}
        </span>
      ) : null}
    </Link>
  );
}

export function Sidebar({ role }: { role: Role }) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };

  return <SidebarView role={role} pathname={pathname} onLogout={handleLogout} />;
}

/** 동적 경로에서는 주소가 정해지기 전에 pathname 없이 먼저 그린다. */
export function SidebarView({
  role,
  pathname = "",
  onLogout,
}: {
  role: Role;
  pathname?: string;
  onLogout?: () => void;
}) {
  const { nav, cta, home, primaryCtaPaths } = roles[role];

  return (
    <aside className="sticky top-0 h-screen w-[248px] shrink-0 overflow-y-auto bg-surface-container-lowest border-r border-outline-variant/40 flex flex-col justify-between gap-gutter-lg p-gutter-md max-lg:hidden">
      <div className="flex flex-col gap-gutter-lg">
        <Link href={home} className="flex items-center gap-gutter-sm px-gutter-sm pt-gutter-xs">
          <span className="w-9 h-9 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
            <Icon name="verified" className="text-[20px]" />
          </span>
          <span className="min-w-0">
            <span className="block font-title text-title-md leading-tight">마이스터 인증제</span>
            <span className="block font-label text-label-md text-on-surface-variant">
              부산소프트웨어마이스터고
            </span>
          </span>
        </Link>
        <Button
          variant={primaryCtaPaths.includes(pathname) ? "primary" : "neutral"}
          size="cta"
          dialog={cta.dialog}
          className="w-full gap-gutter-sm"
        >
          <Icon name={cta.icon} className="text-[18px]" />
          {cta.label}
        </Button>
        <nav aria-label="주 메뉴" className="flex flex-col gap-gutter-xs">
          {nav.map((item) => (
            <NavLink
              key={item.href}
              item={item}
              current={isCurrentNav(item.href, pathname, home)}
            />
          ))}
        </nav>
      </div>
      <div className="pt-gutter-md border-t border-outline-variant/40 flex flex-col gap-gutter-xs">
        <NavLink
          item={{ href: `${home}/mypage`, label: "마이페이지", icon: "account_circle" }}
          current={pathname === `${home}/mypage`}
        />
        {onLogout ? (
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-md font-label text-label-lg text-on-surface-variant hover:bg-surface-container-low transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Icon name="logout" className="text-[20px]" />
            로그아웃
          </button>
        ) : null}
      </div>
    </aside>
  );
}

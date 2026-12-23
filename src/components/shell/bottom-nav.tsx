"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { DialogButton } from "@/components/dialogs/dialog-button";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";
import { isCurrentNav, roles, type Role } from "@/lib/roles";

const tabClass = (current: boolean) =>
  cn(
    "h-full flex flex-col items-center justify-center gap-0.5 rounded-sm",
    "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary",
    current ? "text-on-serenity dark:text-serenity" : "text-on-surface-variant",
  );

function TabContent({ icon, label, current }: { icon: string; label: string; current: boolean }) {
  return (
    <>
      <span
        className={cn(
          "inline-flex items-center justify-center w-12 h-7 rounded-full transition-colors duration-state-change",
          current && "bg-serenity/35",
        )}
      >
        <Icon name={icon} className="text-[20px]" />
      </span>
      <span className="font-label text-label-sm">{label}</span>
    </>
  );
}

export function BottomNav({ role }: { role: Role }) {
  return <BottomNavView role={role} pathname={usePathname()} />;
}

/** 모바일 하단 탭. 탭에 다 담지 못한 메뉴는 '더보기' 시트로 연다. */
export function BottomNavView({ role, pathname = "" }: { role: Role; pathname?: string }) {
  const { nav, home } = roles[role];
  const tabs = nav.filter((item) => item.tab);
  const currentTab = tabs.find((item) => isCurrentNav(item.href, pathname, home));
  const inMore = pathname !== "" && !currentTab;

  return (
    <nav
      aria-label="모바일 하단 메뉴"
      className="fixed bottom-0 inset-x-0 z-20 h-16 bg-surface-container-lowest border-t border-outline-variant/60 grid grid-cols-5 items-center px-1 lg:hidden"
    >
      {tabs.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item === currentTab ? "page" : undefined}
          className={tabClass(item === currentTab)}
        >
          <TabContent icon={item.icon} label={item.tab!} current={item === currentTab} />
        </Link>
      ))}
      {tabs.length < nav.length ? (
        <DialogButton dialog="more-menu" className={tabClass(inMore)}>
          <TabContent icon="more_horiz" label="더보기" current={inMore} />
        </DialogButton>
      ) : null}
    </nav>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import { roles, type Role } from "@/lib/roles";
import { PlainBar } from "./plain-bar";

export function MobileBar({ role }: { role: Role }) {
  return <MobileBarView role={role} pathname={usePathname()} />;
}

/** 로그인한 화면의 모바일 상단바. 주소가 정해지기 전에는 pathname 없이 그린다. */
export function MobileBarView({ role, pathname = "" }: { role: Role; pathname?: string }) {
  const { home, user, detail } = roles[role];
  const back =
    detail && pathname.startsWith(`${detail.parent}/`)
      ? { href: detail.parent, title: detail.title }
      : undefined;

  return (
    <PlainBar back={back} className="lg:hidden">
      <div className="flex items-center gap-gutter-xs shrink-0">
        <button
          type="button"
          aria-label="새 알림 있음"
          className="relative w-10 h-10 inline-flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Icon name="notifications" className="text-[22px]" />
          <span
            aria-hidden="true"
            className="absolute top-2 right-2 w-2 h-2 rounded-full bg-error"
          />
        </button>
        <Link
          href={`${home}/mypage`}
          aria-label="마이페이지"
          aria-current={pathname === `${home}/mypage` ? "page" : undefined}
          className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-label-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 aria-[current=page]:ring-2 aria-[current=page]:ring-serenity"
        >
          {user.initials}
        </Link>
      </div>
    </PlainBar>
  );
}

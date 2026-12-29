"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/api/auth-store";
import { roles, type Role } from "@/lib/roles";
import { NotificationLink } from "./notification-link";
import { PlainBar } from "./plain-bar";
import { userInitials } from "./shell-user";
import { YearSelect } from "./year-select";

/** 로그인한 화면의 모바일 상단바 */
export function MobileBar({ role }: { role: Role }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const { home, detail } = roles[role];
  const back =
    detail && pathname.startsWith(`${detail.parent}/`)
      ? { href: detail.parent, title: detail.title }
      : undefined;

  return (
    <PlainBar back={back} homeHref={home} className="lg:hidden">
      {user ? (
        <div className="flex items-center gap-gutter-xs shrink-0">
          <YearSelect />
          <NotificationLink role={role} />
          <Link
            href={`${home}/mypage`}
            aria-label="마이페이지"
            aria-current={pathname === `${home}/mypage` ? "page" : undefined}
            className="group w-10 h-10 -mr-1 inline-flex items-center justify-center rounded-full focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-label-md group-aria-[current=page]:ring-2 group-aria-[current=page]:ring-serenity">
              {userInitials(user)}
            </span>
          </Link>
        </div>
      ) : null}
    </PlainBar>
  );
}

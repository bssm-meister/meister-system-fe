"use client";

import Link from "next/link";
import { useAuth } from "@/lib/api/auth-store";
import { roles, type Role } from "@/lib/roles";
import { NotificationLink } from "./notification-link";
import { userAffiliation, userInitials } from "./shell-user";
import { YearSelect } from "./year-select";

export function TopBar({ role }: { role: Role }) {
  const { user } = useAuth();

  return (
    <header className="h-16 bg-surface-sunken border-b border-outline-variant/40 px-gutter-lg flex items-center justify-between gap-gutter-md shrink-0 max-lg:hidden">
      <YearSelect />
      {user ? (
        <div className="flex items-center gap-gutter-xs">
          <NotificationLink role={role} />
          <Link
            href={`${roles[role].home}/mypage`}
            className="flex items-center gap-gutter-sm py-gutter-xs pl-gutter-xs pr-gutter-md rounded-full hover:bg-surface-container-low transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span
              aria-hidden="true"
              className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-label-md"
            >
              {userInitials(user)}
            </span>
            <span className="flex flex-col leading-tight">
              <span className="font-label text-label-lg text-on-surface">{user.name}</span>
              <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                {userAffiliation(user)}
              </span>
            </span>
          </Link>
        </div>
      ) : null}
    </header>
  );
}

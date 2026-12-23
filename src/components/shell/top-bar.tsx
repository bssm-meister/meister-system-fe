import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";
import { roles, type Role } from "@/lib/roles";

export function TopBar({ role }: { role: Role }) {
  const { scope, user } = roles[role];

  return (
    <header className="h-16 bg-surface-container-lowest border-b border-outline-variant/40 px-gutter-lg flex items-center justify-between gap-gutter-md shrink-0 max-lg:hidden">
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
        <Badge tone="plain" className="gap-gutter-xs tabular-nums">
          <Icon name="calendar_today" className="text-[16px] text-primary" />
          2026 학년도
        </Badge>
        <Badge tone="serenity">{scope}</Badge>
        <button
          type="button"
          aria-label="알림 3건"
          className="relative inline-flex items-center justify-center w-10 h-10 rounded-full text-on-surface-variant hover:bg-surface-container-low transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Icon name="notifications" className="text-[22px]" />
          <span
            aria-hidden="true"
            className="absolute top-1 right-1 inline-flex items-center justify-center min-w-4 h-4 px-gutter-xs rounded-full bg-error text-on-error font-label text-label-md leading-none tabular-nums"
          >
            3
          </span>
        </button>
        <div className="flex items-center gap-gutter-sm pl-gutter-sm border-l border-outline-variant/40">
          <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-label-md">
            {user.initials}
          </div>
          <div className="leading-tight">
            <div className="font-label text-label-lg">{user.name}</div>
            {user.caption ? (
              <div className="font-label text-label-md text-on-surface-variant tabular-nums">
                {user.caption}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}

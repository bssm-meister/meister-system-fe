"use client";

import { useEffect, useRef, useState } from "react";
import { NotificationList } from "@/components/account/notification-list";
import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";
import type { Role } from "@/lib/roles";
import { useUnreadCount } from "./unread-count";

/** 읽지 않은 알림 수를 보이고, 누르면 종 아이콘 아래에 M3 Expressive + TDS 무드의 비차단 알림 팝오버를 연다. */
export function NotificationLink({ role }: { role: Role }) {
  const count = useUnreadCount();
  const [open, setOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function toggleOpen() {
    setOpen((prev) => {
      const next = !prev;
      if (next) setHasOpened(true);
      return next;
    });
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={toggleOpen}
        aria-expanded={open}
        aria-label={count > 0 ? `알림, 읽지 않음 ${count}건` : "알림"}
        className={cn(
          "relative inline-flex items-center justify-center w-10 h-10 rounded-full transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary",
          open
            ? "bg-primary-soft text-primary"
            : "text-on-surface-variant hover:bg-surface-container-low",
        )}
      >
        <Icon name="notifications" className="text-[22px]" />
        {count > 0 ? (
          <span
            aria-hidden="true"
            className="absolute top-0.5 right-0.5 inline-flex items-center justify-center min-w-4 h-4 px-gutter-xs rounded-full bg-error text-on-error font-label text-label-sm leading-none! tabular-nums"
          >
            {count > 99 ? "99+" : count}
          </span>
        ) : null}
      </button>

      <section
        role="region"
        aria-label="알림"
        aria-hidden={!open}
        className={cn(
          "absolute right-0 top-full mt-2 z-50 w-[min(92vw,420px)] max-h-[72dvh] flex flex-col overflow-hidden",
          "rounded-[24px] border border-outline-variant/40 bg-surface-container-lowest text-on-surface shadow-xl",
          "origin-top-right transition-all",
          open
            ? "opacity-100 scale-100 translate-y-0 duration-surface-enter ease-surface-enter pointer-events-auto"
            : "opacity-0 scale-95 -translate-y-1.5 duration-surface-exit ease-surface-exit pointer-events-none",
        )}
      >
        <div className="flex items-center justify-between gap-gutter-sm px-gutter-lg pt-gutter-md pb-gutter-sm border-b border-outline-variant/35">
          <div className="flex items-center gap-gutter-xs">
            <h2 className="font-title text-title-md text-on-surface">알림</h2>
            {count > 0 ? (
              <Badge tone="primary" className="tabular-nums">
                {count}건
              </Badge>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="알림 닫기"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface-variant hover:bg-surface-container-low transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Icon name="close" className="text-[18px]" />
          </button>
        </div>
        <div className="overflow-y-auto px-gutter-lg py-gutter-md">
          {hasOpened ? (
            <NotificationList role={role} showHeader={false} onNavigate={() => setOpen(false)} />
          ) : null}
        </div>
      </section>
    </div>
  );
}

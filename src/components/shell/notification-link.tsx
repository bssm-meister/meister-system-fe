"use client";

import { useEffect, useRef, useState } from "react";
import { NotificationList } from "@/components/account/notification-list";
import { Icon } from "@/components/ui/icon";
import type { Role } from "@/lib/roles";
import { useUnreadCount } from "./unread-count";

/** 읽지 않은 알림 수를 보이고, 누르면 종 아이콘 아래에 비차단 알림 팝오버를 연다. */
export function NotificationLink({ role }: { role: Role }) {
  const count = useUnreadCount();
  const [open, setOpen] = useState(false);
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

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={count > 0 ? `알림, 읽지 않음 ${count}건` : "알림"}
        className="relative inline-flex items-center justify-center w-10 h-10 rounded-full text-on-surface-variant hover:bg-surface-container-low transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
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

      {open ? (
        <section
          role="region"
          aria-label="알림"
          className="absolute right-0 top-full mt-2 z-50 w-[min(92vw,420px)] max-h-[70vh] overflow-y-auto rounded-xl border border-outline-variant/60 bg-surface-container-high p-gutter-md shadow-2xl flex flex-col gap-gutter-sm"
        >
          <div className="flex items-center justify-between gap-gutter-sm pb-gutter-xs border-b border-outline-variant/40">
            <h2 className="font-title text-title-md text-on-surface">알림</h2>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="알림 닫기"
              className="inline-flex items-center justify-center w-8 h-8 rounded-full text-on-surface-variant hover:bg-surface-container-low transition-colors"
            >
              <Icon name="close" className="text-[18px]" />
            </button>
          </div>
          <NotificationList role={role} showHeader={false} onNavigate={() => setOpen(false)} />
        </section>
      ) : null}
    </div>
  );
}

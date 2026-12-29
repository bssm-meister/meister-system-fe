"use client";

import { useDialog } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";
import type { Role } from "@/lib/roles";
import { useUnreadCount } from "./unread-count";

/** 읽지 않은 알림 수를 보이고, 누르면 알림 팝업을 연다. */
export function NotificationLink({ role }: { role: Role }) {
  const count = useUnreadCount();
  const { open } = useDialog();

  return (
    <button
      type="button"
      onClick={() => open("notifications", { data: { role } })}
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
  );
}

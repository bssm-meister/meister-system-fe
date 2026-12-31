"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { DialogButton, DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";
import { roleHomePath, useAuth } from "@/lib/api";
import { cn } from "@/lib/cn";
import { findRole, roles } from "@/lib/roles";

const rowClass =
  "w-full h-12 px-3 rounded-sm flex items-center justify-between transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary";

function RowContent({
  icon,
  label,
  tone = "primary",
}: {
  icon: string;
  label: string;
  tone?: "primary" | "muted" | "error";
}) {
  return (
    <>
      <span className="flex items-center gap-3">
        <Icon
          name={icon}
          className={cn(
            "text-[20px]",
            tone === "primary" && "text-primary",
            tone === "muted" && "text-on-surface-variant",
            tone === "error" && "text-error",
          )}
        />
        <span
          className={cn(
            "font-body text-body-lg",
            tone === "error" ? "text-error" : "text-on-surface",
          )}
        >
          {label}
        </span>
      </span>
      <Icon
        name="chevron_right"
        className={cn(
          "text-[20px]",
          tone === "error" ? "text-error/70" : "text-on-surface-variant",
        )}
      />
    </>
  );
}

/** 모바일 하단 탭에 담지 못한 메뉴 */
export default function MoreMenuDialog() {
  const pathname = usePathname();
  const { close } = useDialog();
  const { role: authRole, logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  const role = authRole ?? findRole(pathname);
  if (!role) return null;

  const { nav, shortcuts = [] } = roles[role];
  const home = roleHomePath(role);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      close();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <DialogFrame padded={false} labelledBy="more-menu-title" className="max-w-[440px]">
      <header className="px-5 pt-7 md:pt-gutter-lg pb-3 flex items-center justify-between gap-3 border-b border-outline-variant/40 shrink-0">
        <h1 id="more-menu-title" className="font-headline text-headline-md text-on-surface">
          더보기
        </h1>
        <DialogCloseButton
          aria-label="닫기"
          className="w-10 h-10 inline-flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary shrink-0"
        >
          <Icon name="close" className="text-[20px]" />
        </DialogCloseButton>
      </header>
      <nav aria-label="더보기 메뉴" className="p-3 pb-5 flex flex-col gap-1">
        {nav
          .filter((item) => !item.tab)
          .map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={close}
              className={cn(rowClass, "hover:bg-surface-container")}
            >
              <RowContent icon={item.icon} label={item.label} />
            </Link>
          ))}
        {shortcuts.map((item) => (
          <DialogButton
            key={item.dialog}
            dialog={item.dialog}
            className={cn(rowClass, "hover:bg-surface-container")}
          >
            <RowContent icon={item.icon} label={item.label} />
          </DialogButton>
        ))}
        <hr className="my-1 border-outline-variant/40" />
        <DialogButton
          dialog="bug-report"
          className={cn(rowClass, "hover:bg-surface-container")}
        >
          <RowContent icon="chat" label="문의하기" tone="muted" />
        </DialogButton>
        <Link
          href={`${home}/help`}
          onClick={close}
          className={cn(rowClass, "hover:bg-surface-container")}
        >
          <RowContent icon="help" label="도움말" tone="muted" />
        </Link>
        <Link
          href={`${home}/mypage`}
          onClick={close}
          className={cn(rowClass, "hover:bg-surface-container")}
        >
          <RowContent icon="person" label="마이페이지" tone="muted" />
        </Link>
        <button
          type="button"
          disabled={loggingOut}
          onClick={() => void handleLogout()}
          className={cn(rowClass, "hover:bg-error-container/40 disabled:opacity-60")}
        >
          <RowContent icon="logout" label={loggingOut ? "로그아웃 중..." : "로그아웃"} tone="error" />
        </button>
      </nav>
    </DialogFrame>
  );
}

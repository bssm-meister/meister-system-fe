"use client";

import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";
import { useAuth } from "@/lib/api/auth-store";

export default function SessionExpiredDialog() {
  const { close } = useDialog();
  const { dismissSessionExpired } = useAuth();

  return (
    <DialogFrame
      labelledBy="session-expired-title"
      describedBy="session-expired-desc"
      role="alertdialog"
      className="max-w-[440px]"
    >
      <DialogHeader
        titleId="session-expired-title"
        title="다시 로그인해 주세요"
        icon="schedule"
        tone="warning"
        closable={false}
      />
      <p
        id="session-expired-desc"
        className="font-body text-body-md text-on-surface-variant text-pretty"
      >
        오래 사용하지 않아 로그인이 끝났습니다.
      </p>
      <DialogFooter>
        <Link
          href="/login"
          onClick={() => {
            dismissSessionExpired();
            close();
          }}
          className={buttonClass({ pill: true, className: "gap-gutter-sm" })}
        >
          <Icon name="login" className="text-[18px]" />
          다시 로그인
        </Link>
      </DialogFooter>
    </DialogFrame>
  );
}

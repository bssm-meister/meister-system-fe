"use client";

import { NotificationList } from "@/components/account/notification-list";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import type { Role } from "@/lib/roles";

export type NotificationsDialogData = {
  role: Role;
};

export default function NotificationsDialog() {
  const data = useDialogData<NotificationsDialogData>({ role: "student" });
  const { close } = useDialog();

  return (
    <DialogFrame
      labelledBy="notifications-dialog-title"
      describedBy="notifications-dialog-desc"
      className="max-w-[540px]"
    >
      <DialogHeader
        titleId="notifications-dialog-title"
        title="알림"
        descriptionId="notifications-dialog-desc"
        description="최근 받은 알림을 확인하고 읽음 처리합니다."
      />
      <div className="max-h-[60vh] overflow-y-auto pr-1">
        <NotificationList role={data.role} showHeader={false} onNavigate={close} />
      </div>
      <DialogFooter>
        <Button variant="primary" size="compact" pill closesDialog>
          닫기
        </Button>
      </DialogFooter>
    </DialogFrame>
  );
}

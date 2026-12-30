"use client";

import { accountRoleLabel, formatAccountClassroom } from "@/app/admin/users/accounts";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData, useDialogSubmitState } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import type { AdminAccount } from "@/lib/api/endpoints/admin";

export type AccountBulkData = {
  mode: "deactivate" | "restore";
  accounts: AdminAccount[];
};

/** 여러 계정을 한꺼번에 처리하기 전에 누구인지 모두 보여 준다. 고른 사람이 다른 쪽에 있을 수 있다. */
export default function AccountBulkDialog() {
  const { isSubmitting } = useDialogSubmitState();
  const { mode, accounts } = useDialogData<AccountBulkData>({ mode: "deactivate", accounts: [] });
  const isDeactivate = mode === "deactivate";

  return (
    <DialogFrame
      labelledBy="account-bulk-title"
      describedBy="account-bulk-desc"
      role="alertdialog"
      className="max-w-[480px]"
    >
      <DialogHeader
        titleId="account-bulk-title"
        title={
          isDeactivate
            ? `계정 ${accounts.length}개를 비활성화할까요?`
            : `계정 ${accounts.length}개를 다시 사용하게 할까요?`
        }
        icon={isDeactivate ? "warning" : "restore"}
        tone={isDeactivate ? "warning" : "success"}
      />
      <DialogForm className="flex flex-col gap-gutter-md">
        <p
          id="account-bulk-desc"
          className="font-body text-body-md text-on-surface-variant text-pretty"
        >
          {isDeactivate
            ? "아래 계정으로 로그인할 수 없게 하고, 로그인된 기기에서도 모두 로그아웃합니다. 나중에 다시 사용하게 할 수 있습니다."
            : "아래 계정으로 다시 로그인할 수 있게 합니다."}
        </p>
        <ul
          aria-label="고른 계정"
          tabIndex={0}
          className="max-h-[240px] overflow-y-auto rounded-md border border-outline-variant/60 bg-surface-container-lowest divide-y divide-outline-variant/30 tabular-nums focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
        >
          {accounts.map((account) => (
            <li
              key={account.uuid}
              className="px-gutter-md py-gutter-sm flex flex-wrap items-baseline justify-between gap-x-gutter-md"
            >
              <span className="font-title text-title-md text-on-surface">
                {account.name}{" "}
                <span className="font-body text-body-sm text-on-surface-variant">{account.id}</span>
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">
                {[accountRoleLabel(account), formatAccountClassroom(account)]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </li>
          ))}
        </ul>
        {isDeactivate ? (
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="account-bulk-reason"
              className="font-label text-label-md text-on-surface"
            >
              비활성화 사유 (필수, 255자까지)
            </label>
            <input
              id="account-bulk-reason"
              name="reason"
              type="text"
              required
              pattern=".*\S.*"
              title="사유를 입력해 주세요."
              maxLength={255}
              placeholder="예: 전출, 퇴직"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
        ) : null}
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button
            variant={isDeactivate ? "destructive" : "primary"}
            size="md"
            pill
            type="submit"
            className="gap-gutter-sm"
          >
            <Icon name={isDeactivate ? "person_off" : "restore"} className="text-[18px]" />
            {isSubmitting
              ? "처리 중..."
              : isDeactivate
                ? `${accounts.length}명 비활성화`
                : `${accounts.length}명 다시 사용`}
          </Button>
        </DialogFooter>
      </DialogForm>
    </DialogFrame>
  );
}

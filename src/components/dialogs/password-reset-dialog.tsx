"use client";

import { useState } from "react";
import { IssuedCredentialDialog } from "@/app/admin/users/issued-credential-dialog";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { adminApi, ApiError } from "@/lib/api";
import type { AdminResetPasswordResult } from "@/lib/api/endpoints/admin";

export type PasswordResetDialogData = {
  uuid: string;
  loginId: string;
  name: string;
  email: string | null;
  onSaved?: () => void;
};

export default function PasswordResetDialog() {
  const { uuid, loginId, name, email, onSaved } = useDialogData<PasswordResetDialogData>({
    uuid: "",
    loginId: "",
    name: "",
    email: null,
  });
  const { close } = useDialog();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AdminResetPasswordResult | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const issued = await adminApi.resetPassword(uuid, {
        notify_email: true,
        include_temp_password_in_email: false,
      });
      setResult(issued);
      onSaved?.();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "비밀번호를 초기화하지 못했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (result) {
    return (
      <IssuedCredentialDialog
        title="비밀번호를 초기화했습니다"
        fields={[
          { label: "이름", value: name },
          { label: "아이디", value: result.login_id },
        ]}
        passwordLabel="임시 비밀번호"
        password={result.temp_password}
        note={
          result.email_notified
            ? "초기화했다는 안내 이메일을 보냈습니다. 이메일에는 임시 비밀번호가 없습니다."
            : undefined
        }
        onClose={close}
      />
    );
  }

  return (
    <DialogFrame
      labelledBy="pw-reset-title"
      describedBy="pw-reset-desc"
      role="alertdialog"
      busy={isSubmitting}
      className="max-w-[480px]"
    >
      <DialogHeader
        titleId="pw-reset-title"
        title="비밀번호를 초기화할까요?"
        icon="warning"
        tone="warning"
      />
      <form
        aria-busy={isSubmitting}
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-gutter-md"
      >
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
          >
            <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
            <span className="min-w-0 break-words">{error}</span>
          </div>
        ) : null}
        <div className="rounded-md bg-surface-container-lowest px-gutter-md py-gutter-sm flex flex-col">
          <span className="font-title text-title-md text-on-surface">
            {name} ({loginId})
          </span>
          <span className="font-body text-body-sm text-on-surface-variant break-all">
            {email ?? "등록된 이메일 없음"}
          </span>
        </div>
        <p id="pw-reset-desc" className="font-body text-body-md text-on-surface-variant text-pretty">
          지금 쓰는 비밀번호로는 더 이상 로그인할 수 없고, 로그인된 기기에서도 모두 로그아웃됩니다. 새
          임시 비밀번호는 다음 화면에서 한 번만 보여 줍니다.
        </p>
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button
            variant="primary"
            size="md"
            pill
            type="submit"
            disabled={isSubmitting}
            className="gap-gutter-sm"
          >
            <Icon name="lock_reset" className="text-[18px]" />
            {isSubmitting ? "초기화 중..." : "초기화"}
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

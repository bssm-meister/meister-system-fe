"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ApiError, authApi, useAuth } from "@/lib/api";

export default function PasswordChangeDialog() {
  const router = useRouter();
  const { close } = useDialog();
  const { logout } = useAuth();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    if (!currentPassword) {
      setErrorMessage("현재 비밀번호를 입력해 주세요.");
      return;
    }
    if (newPassword.length < 8) {
      setErrorMessage("새 비밀번호는 8자 이상이어야 합니다.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage("새 비밀번호 확인이 일치하지 않습니다.");
      return;
    }
    if (currentPassword === newPassword) {
      setErrorMessage("새 비밀번호는 현재 비밀번호와 달라야 합니다.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      await authApi.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      close();
      await logout();
      router.replace("/login?passwordReset=1");
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : "비밀번호 변경에 실패했습니다. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="pw-change-title"
      describedBy="pw-change-desc"
      busy={isSubmitting}
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="pw-change-title"
        title="비밀번호 변경"
        descriptionId="pw-change-desc"
        description="변경하면 모든 기기에서 로그아웃됩니다. 새 비밀번호로 다시 로그인해 주세요."
      />
      <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" aria-busy={isSubmitting}>
        {errorMessage ? (
          <div
            role="alert"
            className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
          >
            <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
            <span className="min-w-0 break-words">{errorMessage}</span>
          </div>
        ) : null}
        <fieldset disabled={isSubmitting} className="flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="cur-pw" className="font-label text-label-md text-on-surface">
              현재 비밀번호
            </label>
            <input
              id="cur-pw"
              name="current_password"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => {
                setCurrentPassword(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              required
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="new-pw" className="font-label text-label-md text-on-surface">
              새 비밀번호
            </label>
            <input
              id="new-pw"
              name="new_password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              required
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            <p className="font-label text-label-md text-on-surface-variant">
              영문 대소문자·숫자·특수문자를 섞어 8자 이상
            </p>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="confirm-pw" className="font-label text-label-md text-on-surface">
              새 비밀번호 확인
            </label>
            <input
              id="confirm-pw"
              name="confirm_password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              required
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </fieldset>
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
            {isSubmitting ? "변경 중..." : "변경"}
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

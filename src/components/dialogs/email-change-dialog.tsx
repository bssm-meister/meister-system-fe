"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ApiError, authApi, useAuth } from "@/lib/api";

function maskEmail(email: string): string {
  const [local = "", domain = ""] = email.trim().split("@");
  if (!domain) return email;
  if (local.length <= 2) return `${local[0] ?? "*"}*@${domain}`;
  return `${local.slice(0, Math.min(4, local.length - 1))}***@${domain}`;
}

/** 인증번호 확인까지 마쳤지만 비밀번호가 틀려 돌아온 경우의 상태 */
type EmailChangeData = { verified?: { email: string; token: string }; error?: string };

export default function EmailChangeDialog() {
  const router = useRouter();
  const { open, close } = useDialog();
  const { user, logout } = useAuth();
  const { verified: initialVerified, error: initialError } = useDialogData<EmailChangeData>({});

  const [verified, setVerified] = useState(initialVerified);
  const [newEmail, setNewEmail] = useState(initialVerified?.email ?? "");
  const [password, setPassword] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(initialError ?? null);

  async function changeEmail(email: string, currentPassword: string, token: string) {
    await authApi.changeEmail({
      new_email: email,
      password: currentPassword,
      email_change_token: token,
    });
    await logout();
    router.replace("/login?emailChanged=1");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending) return;

    const trimmedEmail = newEmail.trim().toLowerCase();
    if (!trimmedEmail) {
      setErrorMessage("새 이메일 주소를 입력해 주세요.");
      return;
    }
    if (trimmedEmail.length < 5 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage("올바른 이메일 주소(5자 이상)를 입력해 주세요.");
      return;
    }
    if (user?.email && trimmedEmail === user.email.trim().toLowerCase()) {
      setErrorMessage("현재 사용 중인 이메일과 다른 주소를 입력해 주세요.");
      return;
    }
    if (!password) {
      setErrorMessage("본인 확인을 위해 현재 비밀번호를 입력해 주세요.");
      return;
    }

    const capturedPassword = password;
    setIsSending(true);
    setErrorMessage(null);

    if (verified?.email === trimmedEmail) {
      try {
        await changeEmail(trimmedEmail, capturedPassword, verified.token);
        close();
      } catch (err: unknown) {
        // 확인해 둔 인증이 만료됐을 수도 있으므로 다음에는 인증번호부터 다시 받는다.
        setVerified(undefined);
        setErrorMessage(
          err instanceof ApiError ? err.message : "이메일을 변경하지 못했습니다. 다시 시도해 주세요.",
        );
      } finally {
        setIsSending(false);
      }
      return;
    }

    try {
      const res = (await authApi.sendOtp({
        email: trimmedEmail,
        purpose: "email_change",
      })) as { cooldown_seconds?: number; masked_email?: string } | null;

      open("email-otp", {
        data: {
          email: trimmedEmail,
          purpose: "email_change",
          masked_email: res?.masked_email ?? maskEmail(trimmedEmail),
          cooldown_seconds: res?.cooldown_seconds ?? 60,
        },
        onSubmit: async (form) => {
          const code = String(form.get("code") ?? "").trim();
          if (code.length !== 6) {
            throw new Error("6자리 인증번호를 모두 입력해 주세요.");
          }
          const verifyRes = await authApi.verifyOtp({
            email: trimmedEmail,
            code,
            purpose: "email_change",
          });
          // 서버는 용도와 관계없이 reset_token 필드로 1회용 토큰을 준다.
          const emailChangeToken = verifyRes.reset_token ?? verifyRes.email_change_token;
          if (!emailChangeToken) {
            throw new Error("인증을 확인하지 못했습니다. 인증번호를 다시 받아 주세요.");
          }
          try {
            await changeEmail(trimmedEmail, capturedPassword, emailChangeToken);
          } catch (err: unknown) {
            // 인증번호는 이미 쓰였다. 비밀번호만 다시 넣으면 되도록 첫 화면으로 돌아간다.
            open("email-change", {
              data: {
                verified: { email: trimmedEmail, token: emailChangeToken },
                error:
                  err instanceof ApiError
                    ? err.message
                    : "이메일을 변경하지 못했습니다. 다시 시도해 주세요.",
              } satisfies EmailChangeData,
            });
          }
        },
      });
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : "인증번호 발송에 실패했습니다. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setIsSending(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="email-change-title"
      describedBy="email-change-desc"
      busy={isSending}
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="email-change-title"
        title="이메일 변경"
        descriptionId="email-change-desc"
        description="현재 비밀번호 확인 후 새 이메일로 6자리 인증번호를 받아 변경합니다."
      />
      <form
        noValidate
        onSubmit={handleSubmit}
        className="flex flex-col gap-gutter-md"
        aria-busy={isSending}
      >
        {errorMessage ? (
          <div
            role="alert"
            className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
          >
            <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
            <span className="min-w-0 break-words">{errorMessage}</span>
          </div>
        ) : null}
        <fieldset disabled={isSending} className="flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="email-change-new" className="font-label text-label-md text-on-surface">
              새 이메일
            </label>
            <input
              id="email-change-new"
              name="new_email"
              type="email"
              autoComplete="email"
              value={newEmail}
              onChange={(e) => {
                setNewEmail(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="새 이메일 주소 입력"
              required
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="email-change-password"
              className="font-label text-label-md text-on-surface"
            >
              현재 비밀번호
            </label>
            <input
              id="email-change-password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="본인 확인을 위한 현재 비밀번호"
              required
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            <p className="font-body text-body-sm text-on-surface-variant">
              변경 완료 시 보안을 위해 모든 기기에서 로그아웃됩니다.
            </p>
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
            disabled={isSending}
            className="gap-gutter-sm"
          >
            <Icon name="mail" className="text-[18px]" />
            {verified?.email === newEmail.trim().toLowerCase()
              ? isSending
                ? "변경 중..."
                : "이메일 변경"
              : isSending
                ? "발송 중..."
                : "인증번호 받기"}
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

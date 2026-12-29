"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthActions } from "@/components/auth/auth-actions";
import { Note } from "@/components/auth/note";
import { TextField } from "@/components/auth/text-field";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";
import { ApiError, authApi, useAuth } from "@/lib/api";
import { resolveAuthenticatedDestination } from "@/lib/login-redirect";
import { maskEmailAddress, writeResetFlow } from "../auth-flow-storage";

export function ForgotPasswordForm() {
  const router = useRouter();
  const { open } = useDialog();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading || !user) return;
    router.replace(resolveAuthenticatedDestination(user));
  }, [isLoading, user, router]);

  const [email, setEmail] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending) return;

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail) {
      setErrorMessage("등록된 이메일 주소를 입력해 주세요.");
      return;
    }

    setIsSending(true);
    setErrorMessage(null);

    try {
      const res = (await authApi.sendOtp({
        email: trimmedEmail,
        purpose: "forgot_password",
      })) as { cooldown_seconds?: number; masked_email?: string } | null;

      open("email-otp", {
        data: {
          email: trimmedEmail,
          purpose: "forgot_password",
          masked_email: res?.masked_email ?? maskEmailAddress(trimmedEmail),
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
            purpose: "forgot_password",
          });
          if (!verifyRes.reset_token) {
            throw new Error("이메일 인증을 마치지 못했습니다. 인증번호를 다시 받아 주세요.");
          }
          writeResetFlow({
            email: trimmedEmail,
            reset_token: verifyRes.reset_token,
          });
          router.push("/forgot-password/reset");
        },
      });
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else if (err instanceof Error && err.message.trim()) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("인증번호 발송에 실패했습니다. 잠시 후 다시 시도해 주세요.");
      }
    } finally {
      setIsSending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" aria-busy={isSending}>
      <TextField
        id="forgot-email"
        name="email"
        type="email"
        label="이메일"
        autoComplete="email"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          if (errorMessage) setErrorMessage(null);
        }}
        placeholder="등록된 학교 이메일 입력"
        required
      />
      <Note tone="info">
        등록된 이메일로 6자리 인증번호를 보냅니다. 60초 뒤에 다시 받을 수 있고, 5번 틀리면 새로
        받아야 합니다.
      </Note>
      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
        >
          <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
          <span className="min-w-0 break-words">{errorMessage}</span>
        </div>
      ) : null}
      <AuthActions
        back={{ label: "로그인으로", icon: "arrow_back", href: "/login" }}
        submit={{
          label: isSending ? "발송 중..." : "인증번호 받기",
          icon: "mail",
          disabled: isSending,
        }}
      />
    </form>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { Note } from "@/components/auth/note";
import { TextField } from "@/components/auth/text-field";
import { Button, buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ApiError, authApi } from "@/lib/api";
import { loginPath } from "@/lib/login-redirect";
import { readResetFlow, writeResetFlow, type ResetFlowState } from "../../auth-flow-storage";

let cachedRaw: string | null | undefined;
let cachedResetFlow: ResetFlowState | null = null;

function subscribeNoop() {
  return () => {};
}

function getResetFlowSnapshot(): ResetFlowState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem("meister_reset_flow");
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cachedResetFlow = readResetFlow();
    }
    return cachedResetFlow;
  } catch {
    return null;
  }
}

export function ResetPasswordForm() {
  const router = useRouter();
  const flow = useSyncExternalStore(subscribeNoop, getResetFlowSnapshot, () => null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mismatchMessage, setMismatchMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isSaved = useRef(false);

  // 인증 정보를 바로 지우면 로그인 화면으로 넘어가기 전에 "인증 정보가 없다"는 안내가 잠깐 보인다.
  // 화면을 떠날 때 지운다.
  useLayoutEffect(
    () => () => {
      if (!isSaved.current) return;
      isSaved.current = false;
      writeResetFlow(null);
      setIsSubmitting(false);
    },
    [],
  );

  function clearMessages() {
    if (mismatchMessage) setMismatchMessage(null);
    if (errorMessage) setErrorMessage(null);
  }

  if (!flow?.email || !flow.reset_token) {
    return (
      <div className="flex flex-col gap-gutter-md">
        <Note tone="warning">
          인증 정보가 없거나 만료되었습니다. 이메일 인증을 다시 진행해 주세요.
        </Note>
        <Link
          href="/forgot-password"
          className={buttonClass({
            variant: "primary",
            size: "lg",
            className: "w-full max-md:rounded-full",
          })}
        >
          비밀번호 찾기로 돌아가기
        </Link>
      </div>
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting || !flow) return;

    const formData = new FormData(event.currentTarget);
    const newPassword = String(formData.get("newPassword") ?? "");
    const confirmPassword = String(formData.get("confirmPassword") ?? "");

    if (newPassword !== confirmPassword) {
      setMismatchMessage("새 비밀번호와 다릅니다. 다시 입력하세요.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      await authApi.forgotPassword({
        email: flow.email,
        reset_token: flow.reset_token,
        new_password: newPassword,
      });
      isSaved.current = true;
      router.replace(loginPath({ notice: "passwordReset" }));
    } catch (err: unknown) {
      setIsSubmitting(false);
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else if (err instanceof Error && err.message.trim()) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("비밀번호 재설정에 실패했습니다. 잠시 후 다시 시도해 주세요.");
      }
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" aria-busy={isSubmitting}>
      <TextField
        id="new-password"
        name="newPassword"
        type="password"
        label="새 비밀번호"
        autoComplete="new-password"
        minLength={8}
        maxLength={72}
        required
        revealable
        helper="영문 대소문자·숫자·특수문자를 섞어 8자 이상"
        onChange={clearMessages}
      />
      <TextField
        id="confirm-password"
        name="confirmPassword"
        type="password"
        label="새 비밀번호 확인"
        autoComplete="new-password"
        minLength={8}
        maxLength={72}
        required
        revealable
        error={mismatchMessage ?? undefined}
        onChange={clearMessages}
      />
      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
        >
          <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
          <span className="min-w-0 break-words">
            {errorMessage} 인증한 지 오래되었다면{" "}
            <Link href="/forgot-password" className="underline">
              이메일 인증을 다시
            </Link>{" "}
            받아 주세요.
          </span>
        </div>
      ) : null}
      <div className="flex flex-col items-center gap-gutter-sm pt-gutter-sm">
        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={isSubmitting}
          className="w-full max-md:rounded-full"
        >
          {isSubmitting ? "저장 중..." : "새 비밀번호 저장"}
        </Button>
        <Link
          href="/"
          className={buttonClass({
            variant: "text",
            size: "sm",
            className: "px-gutter-md max-md:w-full max-md:min-h-10 max-md:rounded-full",
          })}
        >
          처음 화면으로
        </Link>
      </div>
    </form>
  );
}

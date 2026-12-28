"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Note } from "@/components/auth/note";
import { TextField } from "@/components/auth/text-field";
import { Button, buttonClass } from "@/components/ui/button";
import { ApiError, roleHomePath, useAuth } from "@/lib/api";

function extractRemainingAttempts(error: ApiError): number | null {
  const details = error.details;
  if (details && typeof details === "object" && !Array.isArray(details)) {
    const record = details as Record<string, unknown>;
    const raw = record.remaining_attempts ?? record.remainingAttempts;
    if (typeof raw === "number" && Number.isFinite(raw)) return Math.max(0, raw);
  }
  return null;
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);

  const registered = searchParams.get("registered") === "1";
  const passwordReset = searchParams.get("passwordReset") === "1";
  const emailChanged = searchParams.get("emailChanged") === "1";
  const noticeText = emailChanged
    ? "이메일이 변경되어 모든 기기에서 로그아웃되었습니다. 다시 로그인해 주세요."
    : passwordReset
      ? "비밀번호가 재설정되었습니다. 새 비밀번호로 로그인해 주세요."
      : registered
        ? "회원가입이 완료되었습니다. 가입한 이메일(또는 아이디)로 로그인해 주세요."
        : null;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const formData = new FormData(event.currentTarget);
    const username = String(formData.get("username") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    if (!username || !password) {
      setErrorMessage("이메일(또는 아이디)과 비밀번호를 모두 입력해 주세요.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setLocked(false);

    try {
      const user = await login(username, password);
      if (user.must_change_password) {
        router.replace("/change-password");
      } else {
        router.replace(roleHomePath(user.role));
      }
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        const remaining = extractRemainingAttempts(err);
        if (err.status === 429) {
          setLocked(true);
          setErrorMessage(err.message);
        } else if (remaining !== null) {
          setErrorMessage(`${err.message} · 남은 시도 ${remaining}회`);
        } else {
          setErrorMessage(err.message);
        }
      } else if (err instanceof Error && err.message.trim()) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("로그인에 실패했습니다. 잠시 후 다시 시도해 주세요.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" aria-busy={isSubmitting}>
      {noticeText ? <Note tone="info">{noticeText}</Note> : null}
      <TextField
        id="login-id"
        name="username"
        label="이메일 (또는 아이디)"
        autoComplete="username"
        placeholder="example@bssm.hs.kr"
        required
        onChange={() => {
          if (errorMessage) setErrorMessage(null);
          if (locked) setLocked(false);
        }}
      />
      <TextField
        id="login-password"
        name="password"
        type="password"
        label="비밀번호"
        autoComplete="current-password"
        placeholder="비밀번호를 입력하세요"
        required
        revealable
        error={errorMessage ?? undefined}
        onChange={() => {
          if (errorMessage) setErrorMessage(null);
          if (locked) setLocked(false);
        }}
      />
      <div className="flex justify-end">
        <Link
          href="/forgot-password"
          className={buttonClass({
            variant: "text",
            size: "sm",
            className: "max-md:rounded-full",
          })}
        >
          비밀번호 찾기
        </Link>
      </div>
      <Button
        type="submit"
        variant="primary"
        size="lg"
        disabled={isSubmitting || locked}
        className="w-full max-md:rounded-full"
      >
        {isSubmitting ? "로그인 중..." : "로그인"}
      </Button>
    </form>
  );
}

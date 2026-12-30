"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Button, buttonClass } from "@/components/ui/button";
import { ApiError, useAuth } from "@/lib/api";
import { signedInPath, type LoginNotice, type LoginRequest } from "@/lib/login-redirect";
import { Note } from "./note";
import { TextField } from "./text-field";

const noticeTexts: Record<LoginNotice, string> = {
  registered: "회원가입이 완료되었습니다. 가입한 이메일(또는 아이디)로 로그인해 주세요.",
  passwordReset: "비밀번호가 변경되었습니다. 새 비밀번호로 로그인해 주세요.",
  emailChanged: "이메일이 변경되어 모든 기기에서 로그아웃되었습니다. 다시 로그인해 주세요.",
};

function extractRemainingAttempts(error: ApiError): number | null {
  const details = error.details;
  if (details && typeof details === "object" && !Array.isArray(details)) {
    const record = details as Record<string, unknown>;
    const raw = record.remaining_attempts ?? record.remainingAttempts;
    if (typeof raw === "number" && Number.isFinite(raw)) return Math.max(0, raw);
  }
  return null;
}

function toLoginError(err: unknown): string {
  if (err instanceof ApiError) {
    const remaining = extractRemainingAttempts(err);
    return remaining === null ? err.message : `${err.message} · 남은 시도 ${remaining}회`;
  }
  if (err instanceof Error && err.message.trim()) return err.message;
  return "로그인에 실패했습니다. 잠시 후 다시 시도해 주세요.";
}

/** 보던 화면 위에 띄우는 로그인 창. 닫으면 그 화면이 그대로 남는다. */
export function LoginModal({
  next,
  notice,
  onClose,
  closesOnBack,
}: LoginRequest & {
  onClose: () => void;
  /** 주소로 여닫을 때는 끈다 */
  closesOnBack?: boolean;
}) {
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const { close } = useDialog();
  const { user, login } = useAuth();
  const [username, setUsername] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 다른 탭에서 로그인한 경우도 여기서 처리한다.
  useEffect(() => {
    if (!user) return;
    close();
    router.replace(signedInPath(user, next));
  }, [user, next, close, router]);

  // 창을 열면 닫기 버튼에 초점이 가므로 입력란으로 옮긴다.
  useEffect(() => {
    formRef.current?.querySelector("input")?.focus();
  }, []);

  const clearError = () => setErrorMessage(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const formData = new FormData(event.currentTarget);
    const trimmedUsername = username.trim();
    const password = String(formData.get("password") ?? "");
    if (!trimmedUsername || !password) {
      setErrorMessage("이메일(또는 아이디)과 비밀번호를 모두 입력해 주세요.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await login(trimmedUsername, password);
    } catch (err: unknown) {
      setErrorMessage(toLoginError(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy={`${id}-title`}
      describedBy={`${id}-desc`}
      busy={isSubmitting}
      confirmDiscard={false}
      onClose={onClose}
      closesOnBack={closesOnBack}
      className="max-w-[440px]"
    >
      <DialogHeader
        titleId={`${id}-title`}
        title="로그인"
        descriptionId={`${id}-desc`}
        description={
          next
            ? "로그인하면 보려던 화면으로 이동합니다."
            : "학교 이메일 또는 아이디로 로그인합니다."
        }
      />
      <form
        ref={formRef}
        onSubmit={handleSubmit}
        className="flex flex-col gap-gutter-md max-md:pb-gutter-lg"
        aria-busy={isSubmitting}
      >
        {notice ? <Note tone="info">{noticeTexts[notice]}</Note> : null}
        <TextField
          id={`${id}-username`}
          name="username"
          label="이메일 (또는 아이디)"
          autoComplete="username"
          placeholder="example@bssm.hs.kr"
          value={username}
          inlineSuffix={username && !username.includes("@") ? "@bssm.hs.kr" : undefined}
          required
          onChange={(e) => {
            setUsername(e.target.value);
            clearError();
          }}
        />
        <TextField
          id={`${id}-password`}
          name="password"
          type="password"
          label="비밀번호"
          autoComplete="current-password"
          placeholder="비밀번호를 입력하세요"
          required
          revealable
          error={errorMessage ?? undefined}
          onChange={clearError}
        />
        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          className="w-full mt-gutter-xs max-md:rounded-full"
        >
          {isSubmitting ? "로그인 중..." : "로그인"}
        </Button>
        <div className="flex items-center justify-center gap-gutter-sm">
          {[
            { href: "/signup", label: "회원가입" },
            { href: "/forgot-password", label: "비밀번호 찾기" },
          ].map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              onClick={close}
              className={buttonClass({ variant: "text", size: "cta", label: "md", pill: true })}
            >
              {label}
            </Link>
          ))}
        </div>
      </form>
    </DialogFrame>
  );
}

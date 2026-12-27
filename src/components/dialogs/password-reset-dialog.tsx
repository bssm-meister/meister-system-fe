"use client";

import { useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { adminApi, ApiError } from "@/lib/api";
import type { AdminResetPasswordResult } from "@/lib/api/endpoints/admin";
import { roleTone, type Account } from "@/lib/user-account";

type ResetTarget = Account & {
  uuid?: string;
  user_uuid?: string;
};

const fallback: ResetTarget = {
  loginId: "-",
  name: "-",
  kind: "학생",
  email: "",
  status: "활성",
  lastLogin: "-",
};

export default function PasswordResetDialog() {
  const account = useDialogData<ResetTarget>(fallback);
  const { name, studentId, loginId, kind, classroom, email } = account;
  const userUuid = account.user_uuid ?? account.uuid;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<AdminResetPasswordResult | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleReset(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting || result) return;

    if (!userUuid) {
      setErrorMessage("대상 사용자의 UUID 정보가 없어 비밀번호를 초기화할 수 없습니다.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const data = await adminApi.resetPassword(userUuid);
      setResult(data);
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : "비밀번호 초기화에 실패했습니다. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCopy() {
    if (!result?.temp_password) return;
    try {
      await navigator.clipboard.writeText(result.temp_password);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrorMessage("클립보드 복사에 실패했습니다. 직접 선택하여 복사해 주세요.");
    }
  }

  return (
    <DialogFrame labelledBy="pw-reset-title" describedBy="pw-reset-desc" className="max-w-[560px]">
      <DialogHeader
        titleId="pw-reset-title"
        title="관리자 비밀번호 초기화"
        descriptionId="pw-reset-desc"
        description="선택한 사용자의 비밀번호를 서버에서 생성한 임시 비밀번호로 초기화합니다"
      />
      <form onSubmit={handleReset} className="flex flex-col gap-gutter-md" aria-busy={isSubmitting}>
        <div className="pb-gutter-md border-b border-outline-variant/40 flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <div className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-label-md shrink-0">
              {name[0] ?? "?"}
            </div>
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-gutter-xs">
                <span className="font-title text-title-md text-on-surface truncate">{name}</span>
                <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                  {studentId ?? loginId}
                </span>
              </div>
              <span className="font-label text-label-md text-on-surface-variant truncate">
                {[classroom, email].filter(Boolean).join(" · ") || "-"}
              </span>
            </div>
          </div>
          <Badge tone={kind === "학생" ? "serenity" : roleTone(account)}>{kind}</Badge>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
          >
            <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
            <span className="min-w-0 break-words">{errorMessage}</span>
          </div>
        ) : null}

        {result ? (
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">
              발급된 임시 비밀번호 (서버 생성)
            </span>
            <div className="rounded-md bg-surface-container-lowest border border-outline-variant/60 px-gutter-md py-gutter-sm min-h-12 flex items-center justify-between gap-gutter-md">
              <code className="font-mono text-title-md text-on-surface tracking-wide tabular-nums select-all">
                {result.temp_password}
              </code>
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs min-h-9 rounded-full bg-primary-soft text-on-primary-soft font-label hover:bg-serenity/30 transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary whitespace-nowrap"
              >
                <Icon name={copied ? "check" : "content_copy"} className="text-[16px]" />
                <span className="font-label text-label-md">{copied ? "복사됨" : "복사"}</span>
              </button>
            </div>
            <p className="font-body text-body-sm text-on-surface-variant">
              {result.email_notified
                ? "사용자에게 초기화 안내 이메일이 발송되었습니다."
                : "초기화가 완료되었습니다. 임시 비밀번호를 사용자에게 안전하게 전달해 주세요."}
            </p>
          </div>
        ) : (
          <div className="rounded-md bg-tertiary-container/60 text-on-tertiary-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
            <Icon name="info" className="text-[18px] shrink-0 mt-0.5" />
            <p className="font-body text-body-sm text-pretty">
              초기화 버튼을 누르면 기존 세션이 모두 만료되며, 서버가 발급한 임시 비밀번호가 이
              화면에 한 번 표시됩니다. 첫 로그인 시 강제 변경이 자동으로 켜집니다.
            </p>
          </div>
        )}

        <DialogFooter>
          {result ? (
            <Button variant="primary" size="md" pill closesDialog>
              닫기
            </Button>
          ) : (
            <>
              <Button variant="text" size="compact" pill closesDialog>
                취소
              </Button>
              <Button
                variant="primary"
                size="md"
                pill
                type="submit"
                disabled={isSubmitting || !userUuid}
                className="gap-gutter-sm"
              >
                <Icon name="lock_reset" className="text-[18px]" />
                {isSubmitting ? "초기화 중..." : "초기화"}
              </Button>
            </>
          )}
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

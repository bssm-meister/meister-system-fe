"use client";

import { useEffect, useRef, useState } from "react";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData, useDialogSubmitState } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ApiError, authApi } from "@/lib/api";
import type { OtpPurpose } from "@/lib/api/endpoints/auth";
import { cn } from "@/lib/cn";

export type EmailOtpDialogData = {
  email?: string;
  purpose?: OtpPurpose;
  invitation_code?: string;
  admin_registration_code?: string;
  name?: string;
  student_number?: string;
  roster_role?: "student" | "teacher";
  masked_email?: string;
  cooldown_seconds?: number;
};

const LENGTH = 6;

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function EmailOtpDialog() {
  const data = useDialogData<EmailOtpDialogData>({});
  const { isSubmitting, clearSubmitError } = useDialogSubmitState();

  const [digits, setDigits] = useState<string[]>(Array(LENGTH).fill(""));
  const [cooldown, setCooldown] = useState<number>(data.cooldown_seconds ?? 60);
  const [isResending, setIsResending] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);

  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  const code = digits.join("");
  const displayEmail = data.masked_email ?? data.email ?? "등록된 이메일";

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  function focusAt(index: number) {
    inputs.current[index]?.focus();
    inputs.current[index]?.select();
  }

  function handleChange(index: number, raw: string) {
    const digit = raw.replace(/\D/g, "").slice(-1);
    setDigits((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });
    clearSubmitError();
    if (resendError) setResendError(null);
    if (digit && index < LENGTH - 1) focusAt(index + 1);
  }

  function handlePaste(event: React.ClipboardEvent) {
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, LENGTH);
    if (!pasted) return;
    event.preventDefault();
    const next = Array.from({ length: LENGTH }, (_, idx) => pasted[idx] ?? "");
    setDigits(next);
    clearSubmitError();
    focusAt(Math.min(pasted.length, LENGTH - 1));
  }

  async function handleResend() {
    if (!data.email || !data.purpose || cooldown > 0 || isResending) return;
    setIsResending(true);
    setResendMessage(null);
    setResendError(null);
    try {
      const res = (await authApi.sendOtp({
        email: data.email,
        purpose: data.purpose,
        ...(data.invitation_code ? { invitation_code: data.invitation_code } : {}),
        ...(data.admin_registration_code
          ? { admin_registration_code: data.admin_registration_code }
          : {}),
        ...(data.name ? { name: data.name } : {}),
        ...(data.student_number ? { student_number: data.student_number } : {}),
        ...(data.roster_role ? { roster_role: data.roster_role } : {}),
      })) as { cooldown_seconds?: number } | null;
      setDigits(Array(LENGTH).fill(""));
      setCooldown(res?.cooldown_seconds ?? 60);
      setResendMessage("새 인증번호를 발송했습니다.");
      focusAt(0);
    } catch (err: unknown) {
      setResendError(
        err instanceof ApiError ? err.message : "인증번호 재전송에 실패했습니다.",
      );
    } finally {
      setIsResending(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="otp-dialog-title"
      describedBy="otp-dialog-desc"
      className="max-w-[560px] md:gap-gutter-lg"
    >
      <DialogHeader
        titleId="otp-dialog-title"
        title="이메일 인증"
        descriptionId="otp-dialog-desc"
        description={`${displayEmail}로 보낸 6자리 코드를 입력하세요.`}
      />
      <DialogForm id="otp-form" className="flex flex-col gap-gutter-md">
        <input type="hidden" name="code" value={code} />
        <input type="hidden" name="email" value={data.email ?? ""} />
        <input type="hidden" name="purpose" value={data.purpose ?? ""} />
        <fieldset className="flex flex-col gap-gutter-md">
          <legend className="sr-only">이메일 인증번호 6자리 입력</legend>
          <div className="grid grid-cols-6 gap-gutter-sm" onPaste={handlePaste}>
            {digits.map((value, index) => (
              <input
                key={index}
                ref={(el) => {
                  inputs.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                autoComplete={index === 0 ? "one-time-code" : "off"}
                maxLength={1}
                value={value}
                aria-label={`인증번호 ${index + 1}번째 자리`}
                onChange={(e) => handleChange(index, e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Backspace" && !digits[index] && index > 0) {
                    e.preventDefault();
                    focusAt(index - 1);
                  }
                }}
                className={cn(
                  "w-full rounded-md border border-outline-variant bg-surface-container-lowest px-0 text-center font-headline text-on-surface tabular-nums transition-colors duration-state-change",
                  "focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20",
                  "min-h-[60px] text-headline-lg",
                )}
              />
            ))}
          </div>
          {resendMessage ? (
            <p role="status" className="font-body text-body-sm text-success">
              {resendMessage}
            </p>
          ) : null}
          {resendError ? (
            <p role="alert" className="font-body text-body-sm text-error">
              {resendError}
            </p>
          ) : null}
          <div className="flex items-center justify-between gap-gutter-md">
            <button
              type="button"
              disabled={cooldown > 0 || isResending || !data.email || !data.purpose}
              onClick={() => void handleResend()}
              className="inline-flex items-center gap-gutter-xs text-primary disabled:text-on-surface-variant disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary rounded-xs"
            >
              <Icon name="refresh" className="text-[16px]" />
              <span className="font-label text-label-md tabular-nums">
                {isResending
                  ? "발송 중..."
                  : cooldown > 0
                    ? `재전송 ${formatTimer(cooldown)}`
                    : "인증번호 재전송"}
              </span>
            </button>
            <span className="font-label text-label-md text-on-surface-variant tabular-nums">
              유효시간 5분 · 최대 5회 시도
            </span>
          </div>
        </fieldset>
        <DialogFooter>
          <DialogCloseButton className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-9 rounded-full text-primary font-label hover:bg-primary-soft transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary whitespace-nowrap">
            <span className="font-label text-label-lg">취소</span>
          </DialogCloseButton>
          <Button
            variant="primary"
            size="md"
            pill
            type="submit"
            disabled={isSubmitting || code.length !== LENGTH}
            className="gap-gutter-sm"
          >
            <Icon name="check_circle" className="text-[18px]" />
            {isSubmitting ? "확인 중..." : "확인"}
          </Button>
        </DialogFooter>
      </DialogForm>
    </DialogFrame>
  );
}

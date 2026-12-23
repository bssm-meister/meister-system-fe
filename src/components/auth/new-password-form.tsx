"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { TextField } from "@/components/auth/text-field";
import { Button, buttonClass } from "@/components/ui/button";

type NewPasswordFormProps = {
  /** 현재(임시) 비밀번호도 함께 확인한다 */
  requireCurrent?: boolean;
  submitLabel: string;
  /** 저장한 뒤 이동할 곳 */
  next: string;
  cancel: { label: string; href: string };
};

export function NewPasswordForm({
  requireCurrent,
  submitLabel,
  next,
  cancel,
}: NewPasswordFormProps) {
  const router = useRouter();
  const [mismatch, setMismatch] = useState(false);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const matches = data.get("newPassword") === data.get("confirmPassword");
        setMismatch(!matches);
        if (matches) router.push(next);
      }}
      className="flex flex-col gap-gutter-md"
    >
      {requireCurrent ? (
        <TextField
          id="current-password"
          name="currentPassword"
          type="password"
          label="현재(임시) 비밀번호"
          autoComplete="current-password"
          required
        />
      ) : null}
      <TextField
        id="new-password"
        name="newPassword"
        type="password"
        label="새 비밀번호"
        autoComplete="new-password"
        minLength={8}
        required
        helper="영문 대소문자·숫자·특수문자를 섞어 8자 이상"
      />
      <TextField
        id="confirm-password"
        name="confirmPassword"
        type="password"
        label="새 비밀번호 확인"
        autoComplete="new-password"
        minLength={8}
        required
        error={mismatch ? "새 비밀번호와 다릅니다. 다시 입력하세요." : undefined}
      />
      <div className="flex flex-col items-center gap-gutter-sm pt-gutter-sm">
        <Button type="submit" variant="primary" size="lg" className="w-full max-md:rounded-full">
          {submitLabel}
        </Button>
        <Link
          href={cancel.href}
          className={buttonClass({
            variant: "text",
            size: "sm",
            className: "px-gutter-md max-md:w-full max-md:min-h-10 max-md:rounded-full",
          })}
        >
          {cancel.label}
        </Link>
      </div>
    </form>
  );
}

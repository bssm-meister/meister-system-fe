"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthActions } from "@/components/auth/auth-actions";
import { TextField } from "@/components/auth/text-field";
import { DialogButton } from "@/components/dialogs/dialog-button";

const consents = [
  { id: "terms", label: "[필수] 이용약관 동의", version: "버전 2026-12-21" },
  { id: "privacy", label: "[필수] 개인정보 수집·이용 동의", version: "버전 2026-12-21" },
];

const checkbox =
  "w-5 h-5 md:w-4 md:h-4 rounded-xs border-outline text-primary focus:ring-primary shrink-0";

export function AccountForm() {
  const router = useRouter();
  const [agreed, setAgreed] = useState<string[]>(["terms"]);
  const allAgreed = agreed.length === consents.length;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        router.push("/login");
      }}
      className="flex flex-col gap-gutter-md"
    >
      <TextField
        id="account-id"
        name="username"
        label="아이디"
        autoComplete="username"
        defaultValue="minjun26"
        required
        helper="로그인할 때 쓰는 아이디 · 이미 쓰는 아이디는 쓸 수 없습니다"
      />
      <TextField
        id="account-password"
        name="password"
        type="password"
        label="비밀번호"
        autoComplete="new-password"
        placeholder="비밀번호를 입력하세요"
        minLength={8}
        required
        revealable
        helper="영문 대소문자·숫자·특수문자를 섞어 8자 이상"
      />
      <TextField
        id="account-password-confirm"
        name="passwordConfirm"
        type="password"
        label="비밀번호 확인"
        autoComplete="new-password"
        placeholder="비밀번호를 한 번 더 입력하세요"
        minLength={8}
        required
        revealable
      />
      <fieldset className="bg-surface-container-low rounded-md p-gutter-md flex flex-col gap-gutter-sm">
        <legend className="sr-only">약관 동의</legend>
        <label className="flex items-center gap-gutter-sm cursor-pointer">
          <input
            type="checkbox"
            checked={allAgreed}
            onChange={() => setAgreed(allAgreed ? [] : consents.map(({ id }) => id))}
            className={checkbox}
          />
          <span className="font-title text-label-lg md:text-title-md text-on-surface">
            전체 동의
          </span>
        </label>
        <div className="border-t border-outline-variant/50" />
        {consents.map(({ id, label, version }) => (
          <div key={id} className="flex items-start md:items-center justify-between gap-gutter-sm">
            <label className="flex items-start gap-gutter-sm cursor-pointer min-w-0">
              <input
                type="checkbox"
                name={id}
                checked={agreed.includes(id)}
                onChange={() =>
                  setAgreed((current) =>
                    current.includes(id)
                      ? current.filter((value) => value !== id)
                      : [...current, id],
                  )
                }
                className={`mt-0.5 ${checkbox}`}
              />
              <span className="flex flex-col min-w-0">
                <span className="font-body text-body-md text-on-surface">{label}</span>
                <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                  {version}
                </span>
              </span>
            </label>
            <DialogButton
              dialog="terms-view"
              aria-label={`${label} 내용 보기`}
              className="font-label text-label-md text-primary hover:underline shrink-0 whitespace-nowrap rounded-xs focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
            >
              보기 ›
            </DialogButton>
          </div>
        ))}
      </fieldset>
      <div className="flex flex-col gap-gutter-xs">
        <AuthActions
          back={{ label: "이전", href: "/signup" }}
          submit={{
            label: "가입 완료",
            icon: "check",
            disabled: !allAgreed,
            describedBy: allAgreed ? undefined : "consent-error",
          }}
        />
        {allAgreed ? null : (
          <p
            id="consent-error"
            role="status"
            className="font-body text-body-sm text-error text-center md:text-right"
          >
            필수 항목에 모두 동의해야 가입할 수 있습니다.
          </p>
        )}
      </div>
    </form>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { TextField } from "@/components/auth/text-field";
import { Button, buttonClass } from "@/components/ui/button";

const MAX_ATTEMPTS = 5;

/** 인증 서버가 붙기 전까지 화면을 둘러보기 위한 예시 아이디 */
const demoAccounts = new Map([
  ["2114", "/student"],
  ["teacher", "/teacher"],
  ["admin", "/admin"],
]);

export function LoginForm() {
  const router = useRouter();
  const [remaining, setRemaining] = useState(MAX_ATTEMPTS);
  const failed = remaining < MAX_ATTEMPTS;
  const locked = remaining === 0;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const username = String(new FormData(event.currentTarget).get("username")).trim();
    const home = demoAccounts.get(username);
    if (home) router.push(home);
    else setRemaining((value) => Math.max(0, value - 1));
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
      <TextField
        id="login-id"
        name="username"
        label="아이디"
        autoComplete="username"
        placeholder="학번 또는 교직원 아이디"
        required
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
        error={
          locked
            ? "로그인 시도 횟수를 모두 썼습니다. 비밀번호 찾기로 다시 설정하세요."
            : failed
              ? `아이디 또는 비밀번호가 맞지 않습니다 · 남은 시도 ${remaining}회`
              : undefined
        }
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
        disabled={locked}
        className="w-full max-md:rounded-full"
      >
        로그인
      </Button>
    </form>
  );
}

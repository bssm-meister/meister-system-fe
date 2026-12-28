import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthPage } from "@/components/auth/auth-page";
import { buttonClass } from "@/components/ui/button";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "로그인" };

export default function LoginPage() {
  return (
    <AuthPage
      title="로그인"
      description="학교 이메일 또는 아이디로 로그인합니다."
      mobileHeader="hero"
    >
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
      <div className="flex items-center justify-center gap-gutter-xs max-md:mt-auto max-md:pt-gutter-sm md:pt-gutter-md md:border-t md:border-outline-variant/40">
        <span className="font-body text-body-md text-on-surface-variant">계정이 없나요?</span>
        <Link
          href="/signup"
          className={buttonClass({
            variant: "text",
            size: "sm",
            className: "max-md:rounded-full",
          })}
        >
          회원가입
        </Link>
      </div>
    </AuthPage>
  );
}

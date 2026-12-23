import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";
import { NewPasswordForm } from "@/components/auth/new-password-form";
import { resetSteps } from "../steps";

export const metadata: Metadata = { title: "비밀번호 찾기 · 새 비밀번호" };

export default function ResetPasswordPage() {
  return (
    <AuthPage title="비밀번호 찾기" mobileHeader="bar" steps={{ ...resetSteps, current: 2 }}>
      <NewPasswordForm
        submitLabel="새 비밀번호 저장"
        next="/login"
        cancel={{ label: "로그인으로", href: "/login" }}
      />
    </AuthPage>
  );
}

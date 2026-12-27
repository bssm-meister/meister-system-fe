import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";
import { resetSteps } from "../steps";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = { title: "비밀번호 찾기 · 새 비밀번호" };

export default function ResetPasswordPage() {
  return (
    <AuthPage title="비밀번호 찾기" mobileHeader="bar" steps={{ ...resetSteps, current: 2 }}>
      <ResetPasswordForm />
    </AuthPage>
  );
}

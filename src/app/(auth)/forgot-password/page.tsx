import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";
import { LoginPrompt } from "@/components/auth/login-prompt";
import { ForgotPasswordForm } from "./forgot-password-form";
import { resetSteps } from "./steps";

export const metadata: Metadata = { title: "비밀번호 찾기" };

export default function ForgotPasswordPage() {
  return (
    <AuthPage title="비밀번호 찾기" mobileHeader="bar" steps={{ ...resetSteps, current: 0 }}>
      <ForgotPasswordForm />
      <LoginPrompt>비밀번호가 기억났나요?</LoginPrompt>
    </AuthPage>
  );
}

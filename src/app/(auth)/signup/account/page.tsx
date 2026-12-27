import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";
import { signupSteps } from "../steps";
import { AccountForm } from "./account-form";

export const metadata: Metadata = { title: "회원가입 · 계정 정보" };

export default function SignupAccountPage() {
  return (
    <AuthPage
      title="회원가입"
      description="로그인할 때 쓸 아이디와 비밀번호를 정합니다."
      mobileHeader="heroCompact"
      steps={{ ...signupSteps, current: 2 }}
    >
      <AccountForm />
    </AuthPage>
  );
}

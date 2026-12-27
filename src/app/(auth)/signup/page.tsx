import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";
import { SignupForm } from "./signup-form";
import { signupSteps } from "./steps";

export const metadata: Metadata = { title: "회원가입" };

export default function SignupPage() {
  return (
    <AuthPage
      title="회원가입"
      description="학교 명단 확인 또는 가입 코드로 이메일을 인증하면 계정이 만들어집니다."
      mobileDescription="명단 확인 또는 가입 코드로 계정을 만듭니다."
      mobileHeader="hero"
      steps={{ ...signupSteps, current: 0 }}
    >
      <SignupForm />
    </AuthPage>
  );
}

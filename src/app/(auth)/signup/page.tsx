import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";
import { LoginPrompt } from "@/components/auth/login-prompt";
import { SignupForm } from "./signup-form";
import { signupSteps } from "./steps";

export const metadata: Metadata = { title: "회원가입" };

export default function SignupPage() {
  return (
    <AuthPage
      title="회원가입"
      description="학교에 등록된 명단이나 학교에서 받은 코드를 확인한 뒤, 이메일을 인증하고 계정을 만듭니다."
      mobileDescription="학교 명단이나 받은 코드로 계정을 만듭니다."
      mobileHeader="hero"
      steps={{ ...signupSteps, current: 0 }}
    >
      <SignupForm />
      <LoginPrompt>이미 계정이 있나요?</LoginPrompt>
    </AuthPage>
  );
}

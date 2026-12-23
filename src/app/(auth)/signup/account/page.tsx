import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";
import { Badge } from "@/components/ui/badge";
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
      <div className="bg-surface-container-low rounded-md px-gutter-md py-gutter-sm md:py-gutter-md flex items-center justify-between gap-gutter-sm max-md:border max-md:border-outline-variant/60">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <div
            aria-hidden="true"
            className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-label-lg shrink-0 max-md:hidden"
          >
            김
          </div>
          <div className="min-w-0">
            <p className="font-title text-label-lg md:text-title-md text-on-surface truncate">
              김민준 · 학생 계정
            </p>
            <p className="font-body text-body-sm text-on-surface-variant truncate max-md:hidden">
              26_1307@bssm.hs.kr
            </p>
          </div>
        </div>
        <Badge tone="success" className="shrink-0">
          이메일 인증됨
        </Badge>
      </div>
      <AccountForm />
    </AuthPage>
  );
}

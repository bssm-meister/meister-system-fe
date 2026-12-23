"use client";

import { useRouter } from "next/navigation";
import { AuthActions } from "@/components/auth/auth-actions";
import { Note } from "@/components/auth/note";
import { TextField } from "@/components/auth/text-field";
import { useDialog } from "@/components/dialogs/dialog-provider";

export function ForgotPasswordForm() {
  const router = useRouter();
  const { open } = useDialog();

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        open("email-otp", { onSubmit: () => router.push("/forgot-password/reset") });
      }}
      className="flex flex-col gap-gutter-md"
    >
      <TextField
        id="forgot-id"
        name="username"
        label="아이디"
        autoComplete="username"
        defaultValue="minjun26"
        placeholder="가입한 아이디 입력"
        required
      />
      <TextField
        id="forgot-email"
        name="email"
        type="email"
        label="이메일"
        autoComplete="email"
        defaultValue="26_1307@bssm.hs.kr"
        placeholder="등록된 학교 이메일 입력"
        required
      />
      <Note tone="info">
        인증번호는 60초 뒤에 다시 받을 수 있고, 5번 틀리면 새로 받아야 합니다.
      </Note>
      <AuthActions
        back={{ label: "로그인으로", icon: "arrow_back", href: "/login" }}
        submit={{ label: "인증번호 받기", icon: "mail" }}
      />
    </form>
  );
}

import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";
import { NewPasswordForm } from "@/components/auth/new-password-form";
import { Note } from "@/components/auth/note";
import { roles } from "@/lib/roles";

export const metadata: Metadata = { title: "비밀번호 변경" };

export default function ChangePasswordPage() {
  return (
    <AuthPage title="비밀번호 변경" mobileHeader="bar" user={roles.student.user}>
      <Note tone="warning">
        처음 로그인했거나 관리자가 비밀번호를 초기화했습니다. 새 비밀번호를 정해야 다른 메뉴를 쓸 수
        있습니다.
      </Note>
      <NewPasswordForm
        requireCurrent
        submitLabel="비밀번호 바꾸고 시작하기"
        next="/student"
        cancel={{ label: "로그아웃", href: "/login" }}
      />
    </AuthPage>
  );
}

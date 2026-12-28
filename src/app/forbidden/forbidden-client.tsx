"use client";

import Link from "next/link";
import { ErrorScreen } from "@/components/error/error-screen";
import { buttonClass } from "@/components/ui/button";
import { roleHomePath, useAuth } from "@/lib/api/auth-store";
import type { AuthRole } from "@/lib/api/types";

const ROLE_LABEL: Record<AuthRole, string> = {
  student: "학생",
  teacher: "교사",
  admin: "관리자",
};

export function ForbiddenClient() {
  const { user, isAuthenticated } = useAuth();
  const roleLabel = user?.role ? ROLE_LABEL[user.role] : "로그인한";
  const backHref = isAuthenticated && user ? roleHomePath(user.role) : "/login";
  const backLabel = isAuthenticated && user ? "대시보드로 돌아가기" : "로그인으로 이동";

  return (
    <ErrorScreen
      tone="denied"
      status="403 · 접근 제한"
      title="이 메뉴를 볼 권한이 없습니다"
      description={`현재 로그인한 ${roleLabel} 계정으로는 접근할 수 없는 페이지입니다.`}
    >
      <Link href={backHref} className={buttonClass({ size: "cta", className: "px-gutter-xl" })}>
        {backLabel}
      </Link>
    </ErrorScreen>
  );
}

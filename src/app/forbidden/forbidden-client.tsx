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
  const { user } = useAuth();

  return (
    <ErrorScreen
      tone="denied"
      status="403 · 접근 제한"
      title="이 메뉴를 볼 권한이 없습니다"
      description={
        user
          ? `${ROLE_LABEL[user.role]} 계정으로는 볼 수 없는 화면입니다.`
          : "로그인한 뒤 다시 열어 주세요."
      }
    >
      <Link
        href={user ? roleHomePath(user.role) : "/login"}
        className={buttonClass({ size: "cta", className: "px-gutter-xl" })}
      >
        {user ? "대시보드로 돌아가기" : "로그인하기"}
      </Link>
    </ErrorScreen>
  );
}

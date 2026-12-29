"use client";

import Link from "next/link";
import { ErrorScreen } from "@/components/error/error-screen";
import { Button, buttonClass } from "@/components/ui/button";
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
      {user ? (
        <Link
          href={roleHomePath(user.role)}
          className={buttonClass({ size: "cta", className: "px-gutter-xl" })}
        >
          대시보드로 돌아가기
        </Link>
      ) : (
        <div className="flex flex-wrap justify-center gap-gutter-sm">
          <Link href="/" className={buttonClass({ variant: "secondary", size: "cta" })}>
            처음 화면으로
          </Link>
          <Button size="cta" dialog="login">
            로그인
          </Button>
        </div>
      )}
    </ErrorScreen>
  );
}

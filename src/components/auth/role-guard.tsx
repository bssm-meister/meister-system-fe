"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/api/auth-store";
import type { AuthRole } from "@/lib/api/types";

type RoleGuardProps = {
  allowed: AuthRole[];
  children: React.ReactNode;
};

/**
 * 역할·인증 상태에 따라 접근을 제어한다.
 * - 미인증: `/login`
 * - `must_change_password`: `/change-password`
 * - 권한 불일치: `/forbidden`
 */
export function RoleGuard({ allowed, children }: RoleGuardProps) {
  const { user, isLoading, isAuthenticated, sessionExpired } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const isAllowed = Boolean(user && allowed.includes(user.role));
  const needsPasswordChange = Boolean(
    user?.must_change_password && pathname !== "/change-password",
  );

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated || !user) {
      // 세션 만료 다이얼로그가 떠 있을 때는 사용자가 직접 로그인으로 이동한다.
      if (!sessionExpired) {
        router.replace("/login");
      }
      return;
    }
    if (needsPasswordChange) {
      router.replace("/change-password");
      return;
    }
    if (!isAllowed) {
      router.replace("/forbidden");
    }
  }, [isLoading, isAuthenticated, user, sessionExpired, needsPasswordChange, isAllowed, router]);

  if (isLoading) {
    return (
      <div
        role="status"
        aria-busy="true"
        className="flex-1 min-h-[240px] flex items-center justify-center p-gutter-lg text-on-surface-variant font-body text-body-md"
      >
        사용자 정보를 확인하는 중입니다…
      </div>
    );
  }

  if (!isAuthenticated || !user || needsPasswordChange || !isAllowed) {
    if (sessionExpired) {
      return (
        <div
          role="status"
          className="flex-1 min-h-[240px] flex items-center justify-center p-gutter-lg text-on-surface-variant font-body text-body-md"
        >
          세션이 만료되었습니다. 다시 로그인해 주세요.
        </div>
      );
    }
    return null;
  }

  return <>{children}</>;
}

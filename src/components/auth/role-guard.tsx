"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { DialogProvider, useDialog } from "@/components/dialogs/dialog-provider";
import { Button, buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { useAcademicYear } from "@/lib/api/academic-year-context";
import { useAuth } from "@/lib/api/auth-store";
import type { AuthRole } from "@/lib/api/types";
import {
  currentPath,
  loginPath,
  roleHomePath,
  type LoginRequest,
} from "@/lib/login-redirect";

type RoleGuardProps = {
  allowed: AuthRole[];
  children: React.ReactNode;
};

/**
 * 역할·인증 상태에 따라 접근을 제어한다. 학년도가 정해진 뒤에 화면을 그린다.
 * - 미인증: 처음 화면에 로그인 창을 띄운다
 * - 로그아웃: 로그아웃할 때 정한 곳. 따로 정하지 않았으면 처음 화면
 * - `must_change_password`: `/change-password`
 * - 권한 불일치: `/forbidden`
 */
export function RoleGuard({ allowed, children }: RoleGuardProps) {
  const {
    user,
    isLoading,
    isAuthenticated,
    connectionFailed,
    retryConnection,
    sessionExpired,
    signedOutPath,
  } = useAuth();
  const { isReady: isYearReady } = useAcademicYear();
  const router = useRouter();
  const pathname = usePathname();
  const hadUserRef = useRef(false);
  const wasExpiredRef = useRef(false);

  const isAllowed = Boolean(user && allowed.includes(user.role));
  const needsPasswordChange = Boolean(user?.must_change_password);

  useEffect(() => {
    if (user) hadUserRef.current = true;
  }, [user]);

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated || !user) {
      // 만료와 연결 실패는 아래 안내 화면에서 사용자가 직접 고른다.
      if (sessionExpired) wasExpiredRef.current = true;
      if (sessionExpired || connectionFailed) return;
      // 로그아웃한 경우가 아니라면 로그인 뒤 보려던 화면으로 돌아온다.
      router.replace(hadUserRef.current ? signedOutPath : loginPath({ next: currentPath() }));
      return;
    }
    if (needsPasswordChange) {
      router.replace("/change-password");
      return;
    }
    if (!isAllowed) {
      // 로그인이 끝난 뒤 다른 역할로 로그인했다면 막힌 화면이 아니라 그 역할의 첫 화면으로 간다.
      router.replace(wasExpiredRef.current ? roleHomePath(user.role) : "/forbidden");
      return;
    }
    wasExpiredRef.current = false;
  }, [
    isLoading,
    isAuthenticated,
    user,
    sessionExpired,
    signedOutPath,
    connectionFailed,
    needsPasswordChange,
    isAllowed,
    pathname,
    router,
  ]);

  if (isLoading) return <GuardStatus>사용자 정보를 확인하는 중입니다…</GuardStatus>;

  if (sessionExpired) {
    return (
      <DialogProvider>
        <GuardNotice
          icon="schedule"
          title="다시 로그인해 주세요"
          description="오래 사용하지 않아 로그인이 끝났습니다. 로그인하면 보던 화면으로 돌아옵니다."
        >
          <div className="flex flex-wrap justify-center gap-gutter-sm">
            <Link href="/" className={buttonClass({ variant: "secondary", size: "cta" })}>
              처음 화면으로
            </Link>
            <LoginAgainButton />
          </div>
        </GuardNotice>
      </DialogProvider>
    );
  }

  if (connectionFailed && !user) {
    return (
      <GuardNotice
        icon="cloud_off"
        title="서버에 연결하지 못했습니다"
        description="로그인은 그대로 있습니다. 인터넷 연결을 확인하고 잠시 후 다시 시도해 주세요."
      >
        <Button size="cta" onClick={retryConnection} className="gap-gutter-sm">
          <Icon name="refresh" className="text-[18px]" />
          다시 시도
        </Button>
      </GuardNotice>
    );
  }

  if (!isAuthenticated || !user || needsPasswordChange || !isAllowed) return null;
  if (!isYearReady) return <GuardStatus>학년도 정보를 불러오는 중입니다…</GuardStatus>;

  return <>{children}</>;
}

function LoginAgainButton() {
  const { open } = useDialog();
  return (
    <Button
      size="cta"
      aria-haspopup="dialog"
      onClick={() => {
        const data: LoginRequest = { next: currentPath() };
        open("login", { data });
      }}
      className="gap-gutter-sm"
    >
      <Icon name="login" className="text-[18px]" />
      다시 로그인
    </Button>
  );
}

function GuardStatus({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="status"
      aria-busy="true"
      className="min-h-dvh flex items-center justify-center bg-surface p-gutter-lg text-on-surface-variant font-body text-body-md"
    >
      {children}
    </div>
  );
}

function GuardNotice({
  icon,
  title,
  description,
  children,
}: {
  icon: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-dvh flex items-center justify-center bg-surface p-gutter-lg">
      <div role="alert" className="max-w-md flex flex-col items-center gap-gutter-md text-center">
        <Icon name={icon} className="text-[40px] text-primary" />
        <h1 className="font-headline text-headline-md text-on-surface text-balance">{title}</h1>
        <p className="font-body text-body-md text-on-surface-variant text-pretty">{description}</p>
        {children}
      </div>
    </main>
  );
}

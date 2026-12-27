"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthPage } from "@/components/auth/auth-page";
import { Note } from "@/components/auth/note";
import { TextField } from "@/components/auth/text-field";
import { Button } from "@/components/ui/button";
import { ApiError, authApi, roleHomePath, useAuth } from "@/lib/api";

export function ChangePasswordClient() {
  const router = useRouter();
  const { user, isLoading, isAuthenticated, refreshUser, logout } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isLoading, isAuthenticated, router]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const formData = new FormData(event.currentTarget);
    const currentPassword = String(formData.get("currentPassword") ?? "");
    const newPassword = String(formData.get("newPassword") ?? "");
    const confirmPassword = String(formData.get("confirmPassword") ?? "");

    if (!currentPassword) {
      setErrorMessage("현재(임시) 비밀번호를 입력해 주세요.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage("새 비밀번호와 다릅니다. 다시 입력하세요.");
      return;
    }
    if (currentPassword === newPassword) {
      setErrorMessage("새 비밀번호는 현재 비밀번호와 달라야 합니다.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      if (user?.must_change_password) {
        const res = (await authApi.forceChangePassword({
          current_password: currentPassword,
          new_password: newPassword,
        })) as { access_token?: string; refresh_token?: string } | null;

        // BE가 기존 토큰을 전역 무효화하고 신규 토큰 쌍을 반환한다.
        if (res?.refresh_token) {
          try {
            window.localStorage.setItem("meister_refresh_token", res.refresh_token);
            window.sessionStorage.removeItem("meister_refresh_token");
          } catch {
            // 스토리지 비활성 시 무시
          }
        }
        // auth-store 내부의 access token Ref를 최신화하기 위해 refreshUser 전에 갱신하거나 재로그인 안내
        const updated = await refreshUser();
        if (updated && !updated.must_change_password) {
          router.replace(roleHomePath(updated.role));
          return;
        }
        // 만약 메모리 액세스 토큰이 구버전이라 401이 난 경우 로그인 화면으로 이동
        await logout();
        router.replace("/login?passwordReset=1");
        return;
      }

      await authApi.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      await logout();
      router.replace("/login?passwordReset=1");
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else if (err instanceof Error && err.message.trim()) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("비밀번호 변경에 실패했습니다. 잠시 후 다시 시도해 주세요.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  const avatarUser = user
    ? { name: user.name, initials: user.name.slice(0, user.role === "student" ? 2 : 1) }
    : undefined;

  return (
    <AuthPage title="비밀번호 변경" mobileHeader="bar" user={avatarUser}>
      <Note tone="warning">
        처음 로그인했거나 관리자가 비밀번호를 초기화했습니다. 새 비밀번호를 정해야 다른 메뉴를 쓸 수
        있습니다.
      </Note>
      {isLoading || !user ? (
        <p className="font-body text-body-md text-on-surface-variant py-gutter-md">
          계정 정보를 확인하는 중입니다...
        </p>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-gutter-md"
          aria-busy={isSubmitting}
        >
          <TextField
            id="current-password"
            name="currentPassword"
            type="password"
            label="현재(임시) 비밀번호"
            autoComplete="current-password"
            required
            revealable
            onChange={() => {
              if (errorMessage) setErrorMessage(null);
            }}
          />
          <TextField
            id="new-password"
            name="newPassword"
            type="password"
            label="새 비밀번호"
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            required
            revealable
            helper="영문 대소문자·숫자·특수문자를 섞어 8자 이상"
            onChange={() => {
              if (errorMessage) setErrorMessage(null);
            }}
          />
          <TextField
            id="confirm-password"
            name="confirmPassword"
            type="password"
            label="새 비밀번호 확인"
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            required
            revealable
            error={errorMessage ?? undefined}
            onChange={() => {
              if (errorMessage) setErrorMessage(null);
            }}
          />
          <div className="flex flex-col items-center gap-gutter-sm pt-gutter-sm">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={isSubmitting}
              className="w-full max-md:rounded-full"
            >
              {isSubmitting ? "변경 중..." : "비밀번호 바꾸고 시작하기"}
            </Button>
            <Button
              type="button"
              variant="text"
              size="sm"
              onClick={handleLogout}
              className="px-gutter-md max-md:w-full max-md:min-h-10 max-md:rounded-full"
            >
              로그아웃
            </Button>
          </div>
        </form>
      )}
    </AuthPage>
  );
}

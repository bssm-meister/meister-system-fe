"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AuthPage } from "@/components/auth/auth-page";
import { Note } from "@/components/auth/note";
import { TextField } from "@/components/auth/text-field";
import { userInitials } from "@/components/shell/shell-user";
import { Button } from "@/components/ui/button";
import { ApiError, authApi, roleHomePath, useAuth } from "@/lib/api";
import { loginPath } from "@/lib/login-redirect";

export function ChangePasswordClient() {
  const router = useRouter();
  const { user, isLoading, isAuthenticated, adoptTokens, refreshUser, logout, signedOutPath } =
    useAuth();
  const hadUserRef = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated) hadUserRef.current = true;
    else if (!isLoading) router.replace(hadUserRef.current ? signedOutPath : loginPath());
  }, [isLoading, isAuthenticated, signedOutPath, router]);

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

        // 서버가 기존 토큰을 모두 무효로 하고 새 토큰을 준다.
        if (res) adoptTokens(res);
        const updated = await refreshUser();
        if (updated && !updated.must_change_password) {
          router.replace(roleHomePath(updated.role));
          return;
        }
        await logout(loginPath({ notice: "passwordReset" }));
        return;
      }

      await authApi.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      await logout(loginPath({ notice: "passwordReset" }));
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

  const avatarUser = user ? { name: user.name, initials: userInitials(user) } : undefined;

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
              onClick={() => void logout()}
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

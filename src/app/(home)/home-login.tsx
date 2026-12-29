"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { LoginModal } from "@/components/auth/login-modal";
import { useAuth } from "@/lib/api/auth-store";
import { readLoginRequest, signedInPath } from "@/lib/login-redirect";

/**
 * 주소에 로그인 요청(`/?login=1`)이 있으면 로그인 창을 띄운다. 주소로 여닫으므로 브라우저의 뒤로 가기로도 닫힌다.
 * 이미 로그인한 사용자는 자기 화면으로 보낸다.
 */
export function HomeLogin({ onClose }: { onClose: () => void }) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const request = readLoginRequest(useSearchParams());
  const next = request?.next;

  useEffect(() => {
    if (isLoading || !user) return;
    router.replace(signedInPath(user, next));
  }, [isLoading, user, next, router]);

  if (!request || isLoading || user) return null;
  return <LoginModal {...request} onClose={onClose} />;
}

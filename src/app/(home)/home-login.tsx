"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { LoginModal } from "@/components/auth/login-modal";
import { useAuth } from "@/lib/api/auth-store";
import { loginPath, readLoginRequest, signedInPath } from "@/lib/login-redirect";

/** 서버에 다녀오지 않고 주소만 바꿔 로그인 창을 연다. */
export function openLogin(event: { preventDefault: () => void }) {
  event.preventDefault();
  window.history.pushState({ loginOpenedHere: true }, "", loginPath());
}

/** 이 화면에서 연 창이면 뒤로 가서 닫고, 로그인 주소로 바로 들어왔으면 주소만 되돌린다. */
function closeLogin() {
  if (window.history.state?.loginOpenedHere) window.history.back();
  else window.history.replaceState(null, "", "/");
}

/**
 * 주소에 로그인 요청(`/?login=1`)이 있으면 로그인 창을 띄운다. 주소로 여닫으므로 브라우저의 뒤로 가기로도 닫힌다.
 * 로그인한 사용자는 보려던 화면(`next`)이나 자기 첫 화면으로 보낸다. 메인 화면에서 옮겨 가는 일은 여기서만 한다.
 */
export function HomeLogin() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const request = readLoginRequest(useSearchParams());
  const next = request?.next;

  useEffect(() => {
    if (isLoading || !user) return;
    router.replace(signedInPath(user, next));
  }, [isLoading, user, next, router]);

  if (!request || isLoading || user) return null;
  return <LoginModal {...request} onClose={closeLogin} closesOnBack={false} />;
}

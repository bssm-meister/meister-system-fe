import type { AuthRole } from "./api/types";

const ROLE_HOME: Record<AuthRole, string> = {
  student: "/student",
  teacher: "/teacher",
  admin: "/admin",
};

const NOTICES = ["registered", "passwordReset", "emailChanged"] as const;

/** 로그인 창 위쪽에 보일 안내 */
export type LoginNotice = (typeof NOTICES)[number];

export type LoginRequest = {
  /** 로그인한 뒤 돌아올 화면 */
  next?: string | null;
  notice?: LoginNotice | null;
};

export function roleHomePath(role: AuthRole): string {
  return ROLE_HOME[role];
}

/** 로그인한 뒤 돌아올 지금 화면. 고른 탭처럼 주소 뒤에 붙은 조건까지 담는다. */
export function currentPath(): string {
  return window.location.pathname + window.location.search;
}

/** 처음 화면에 로그인 창을 띄운 주소 */
export function loginPath({ next, notice }: LoginRequest = {}): string {
  const params = new URLSearchParams({ login: "1" });
  if (notice) params.set("notice", notice);
  if (next) params.set("next", next);
  return `/?${params}`;
}

/** loginPath로 만든 주소에서 로그인 창에 넘길 값을 읽는다. 로그인 창을 띄울 주소가 아니면 null이다. */
export function readLoginRequest(params: Pick<URLSearchParams, "get" | "has">): LoginRequest | null {
  if (!params.has("login")) return null;
  const notice = params.get("notice");
  return {
    next: params.get("next"),
    notice: NOTICES.find((value) => value === notice) ?? null,
  };
}

/** 로그인 뒤 갈 곳. 그 역할의 화면이 아니면(외부 주소 포함) 역할 홈으로 보낸다. */
export function resolveAfterLogin(role: AuthRole, next?: string | null): string {
  const home = roleHomePath(role);
  const path = next?.split("?")[0];
  return next && (path === home || path?.startsWith(`${home}/`)) ? next : home;
}

/** 로그인한 사용자가 갈 곳. 임시 비밀번호를 쓰고 있으면 비밀번호부터 바꾸게 한다. */
export function signedInPath(
  user: { role: AuthRole; must_change_password?: boolean },
  next?: string | null,
): string {
  return user.must_change_password ? "/change-password" : resolveAfterLogin(user.role, next);
}

/** 이미 로그인된 사용자가 이동할 목적지. 비밀번호 변경 필수 계정은 /change-password로 보낸다. */
export function resolveAuthenticatedDestination(
  user: { role: AuthRole; must_change_password?: boolean },
  next?: string | null,
): string {
  return signedInPath(user, next ?? null);
}

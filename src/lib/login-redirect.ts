import type { AuthRole } from "./api/types";

const ROLE_HOME: Record<AuthRole, string> = {
  student: "/student",
  teacher: "/teacher",
  admin: "/admin",
};

export function roleHomePath(role: AuthRole): string {
  return ROLE_HOME[role];
}

/** 로그인한 뒤 돌아올 화면을 붙인 로그인 주소 */
export function loginPath(returnTo: string): string {
  return `/login?next=${encodeURIComponent(returnTo)}`;
}

/** 로그인 뒤 갈 곳. 그 역할의 화면이 아니면(외부 주소 포함) 역할 홈으로 보낸다. */
export function resolveAfterLogin(role: AuthRole, next: string | null): string {
  const home = roleHomePath(role);
  return next && (next === home || next.startsWith(`${home}/`)) ? next : home;
}

/** 이미 로그인된 사용자가 이동할 목적지. 비밀번호 변경 필수 계정은 /change-password로 보낸다. */
export function resolveAuthenticatedDestination(
  user: { role: AuthRole; must_change_password?: boolean },
  next?: string | null,
): string {
  if (user.must_change_password) return "/change-password";
  return resolveAfterLogin(user.role, next ?? null);
}

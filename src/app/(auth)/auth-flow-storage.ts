/**
 * 인증 단계 간(OTP 발송 -> 계정 생성 / 비밀번호 재설정) 임시 상태 저장소.
 * 비밀번호 등 민감 정보는 절대 저장하지 않으며, 단기 sessionStorage만 사용한다.
 */

const SIGNUP_STORAGE_KEY = "meister_signup_flow";
const RESET_STORAGE_KEY = "meister_reset_flow";

export type SignupMode = "roster" | "invitation" | "admin";

export type SignupFlowState = {
  mode: SignupMode;
  roster_role?: "student" | "teacher";
  student_number?: string;
  invitation_code?: string;
  admin_registration_code?: string;
  name: string;
  email: string;
  register_token?: string;
  verified?: boolean;
};

export type ResetFlowState = {
  email: string;
  reset_token: string;
};

function readJson<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJson<T>(key: string, value: T | null): void {
  if (typeof window === "undefined") return;
  try {
    if (value === null) {
      window.sessionStorage.removeItem(key);
    } else {
      window.sessionStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // 스토리지 비활성 환경에서는 무시
  }
}

export function readSignupFlow(): SignupFlowState | null {
  return readJson<SignupFlowState>(SIGNUP_STORAGE_KEY);
}

export function writeSignupFlow(state: SignupFlowState | null): void {
  writeJson(SIGNUP_STORAGE_KEY, state);
}

export function readResetFlow(): ResetFlowState | null {
  return readJson<ResetFlowState>(RESET_STORAGE_KEY);
}

export function writeResetFlow(state: ResetFlowState | null): void {
  writeJson(RESET_STORAGE_KEY, state);
}

export function maskEmailAddress(email: string): string {
  const [local = "", domain = ""] = email.trim().split("@");
  if (!domain) return email;
  if (local.length <= 2) return `${local[0] ?? "*"}*@${domain}`;
  return `${local.slice(0, Math.min(4, local.length - 1))}***@${domain}`;
}

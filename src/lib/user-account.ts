import type { BadgeTone } from "@/components/ui/badge";

/** 관리자가 보는 가입 계정. 사용자 화면과 계정 다이얼로그가 같이 쓴다. */
export type Account = {
  loginId: string;
  name: string;
  /** 학생만 있다 */
  studentId?: string;
  kind: "교사" | "학생";
  /** 교사 직책 */
  position?: "정담임" | "부담임" | "일반교사";
  /** 담당 학급 또는 소속 학급 */
  classroom?: string;
  email: string;
  status: "활성" | "휴면";
  lastLogin: string;
  /** 위임 권한 */
  delegations?: string[];
};

export function roleLabel({ kind, position }: Account) {
  return position ? `${kind}·${position}` : kind;
}

export function roleTone({ kind, position }: Account): BadgeTone {
  if (kind === "학생") return "primary";
  return position === "일반교사" ? "plain" : "serenity";
}

export const statusTone: Record<Account["status"], BadgeTone> = {
  활성: "success",
  휴면: "warning",
};

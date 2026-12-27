import type { BadgeTone } from "@/components/ui/badge";
import type { DelegatedPermission } from "@/lib/api";
import type { AdminAccount } from "@/lib/api/endpoints/admin";

export const DELEGATION_LABELS: Record<DelegatedPermission, string> = {
  EXCEL_UPLOAD: "실적 Excel 업로드",
  BATCH_CONFIRM: "2단계 일괄 확정",
  COMMITTEE_DELIBERATE: "인증위원회 심의",
  DEMERIT_ALERT_RECEIVER: "벌점 알림 수신",
};

export function formatAccountClassroom(account: AdminAccount): string | null {
  if (account.grade && account.class_no) {
    return account.number
      ? `${account.grade}학년 ${account.class_no}반 ${account.number}번`
      : `${account.grade}학년 ${account.class_no}반`;
  }
  return null;
}

export function accountRoleLabel(account: AdminAccount): string {
  if (account.role === "admin") return "관리자";
  if (account.role === "student") return "학생";
  return account.position ? `교사·${account.position}` : "교사";
}

export function accountRoleTone(account: AdminAccount): BadgeTone {
  if (account.role === "admin") return "info";
  if (account.role === "student") return "primary";
  return account.position === "일반교사" ? "plain" : "serenity";
}

import type { BadgeTone } from "@/components/ui/badge";

export type ClassStudentRow = {
  student_id: number;
  name: string;
  grade: number;
  class_no: number;
  number: number;
  total_score: number;
  cert_status: string;
  pending_submissions: number;
  net_demerit: number;
  volunteer_hours: number;
};

export function certStatusTone(status: string): BadgeTone {
  if (status === "달성" || status === "인증 가능") return "success";
  if (status === "심사진행중" || status === "검토중") return "info";
  return "warning";
}

export function formatStudentCode(grade: number, classNo: number, num: number): string {
  return `${grade}${classNo}${String(num).padStart(2, "0")}`;
}

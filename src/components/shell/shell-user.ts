import type { UserProfile } from "@/lib/api/types";

/** 아바타에 넣는 글자. 학생은 이름, 교사와 관리자는 성을 쓴다. */
export function userInitials({ name, role }: UserProfile) {
  const trimmed = name.trim();
  return role === "student" ? trimmed.slice(-2) : trimmed.slice(0, 1);
}

/** 이름 아래에 붙는 소속 */
export function userAffiliation({ role, position, grade, class_no, number }: UserProfile) {
  if (role === "admin") return "관리자";
  const classroom = grade && class_no ? `${grade}학년 ${class_no}반` : null;
  if (role === "student") {
    return classroom && number ? `${classroom} ${number}번` : (classroom ?? "학생");
  }
  return [position ?? "교사", classroom].filter(Boolean).join(" · ");
}

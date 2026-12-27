import type { UserProfile } from "@/lib/api";

/** Part C/D 하위 호환용 기본 캡션 */
export const teacherCaption = "담임 교사";

/** 로그인한 교사 정보를 모바일 제목 부제로 조합한다. */
export function formatTeacherCaption(user: UserProfile | null | undefined): string {
  if (!user) return teacherCaption;
  const parts = [user.name];
  if (user.position) parts.push(user.position);
  if (user.grade && user.class_no) {
    parts.push(`${user.grade}학년 ${user.class_no}반`);
  }
  return parts.join(" · ");
}

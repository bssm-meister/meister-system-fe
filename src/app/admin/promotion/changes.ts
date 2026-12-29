import type { BadgeTone } from "@/components/ui/badge";

/** 새 반편성에서 학생의 학적이 어떻게 바뀌는지 */
export function describePromotionStatus(status: string): { label: string; tone: BadgeTone } {
  const code = status.toUpperCase();
  const has = (...words: string[]) => words.some((word) => code.includes(word));

  // DROPOUT에 OUT이, REPEATING에 IN이 들어 있어 전출·전입보다 먼저 가려낸다.
  if (has("GRAD", "졸업")) return { label: "졸업", tone: "serenity" };
  if (has("DROP", "자퇴")) return { label: "자퇴", tone: "error" };
  if (has("LEAVE", "휴학")) return { label: "휴학", tone: "warning" };
  if (has("REPEAT", "유급")) return { label: "유급", tone: "error" };
  if (has("UNMATCH", "누락")) return { label: "명단 불일치", tone: "error" };
  if (has("TRANSFERRED_OUT", "전출")) return { label: "전출", tone: "warning" };
  if (has("TRANSFERRED_IN", "전입")) return { label: "전입", tone: "info" };
  if (has("PROMOT", "ENROLL", "NORMAL", "진급")) return { label: "정상 진급", tone: "success" };
  return { label: "확인 필요", tone: "warning" };
}

export function formatClassLabel(
  grade: number | null,
  classNo: number | null,
  number?: number | null,
): string {
  if (!grade || !classNo) return "—";
  return number ? `${grade}학년 ${classNo}반 ${number}번` : `${grade}학년 ${classNo}반`;
}

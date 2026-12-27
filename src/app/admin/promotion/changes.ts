import type { BadgeTone } from "@/components/ui/badge";

export function promotionStatusLabel(status: string): string {
  const upper = status.toUpperCase();
  if (upper.includes("GRAD")) return "졸업";
  if (upper.includes("OUT") || upper.includes("전출")) return "전출";
  if (upper.includes("IN") || upper.includes("전입")) return "전입";
  if (upper.includes("LEAVE") || upper.includes("휴학")) return "휴학";
  if (upper.includes("DROP") || upper.includes("자퇴")) return "자퇴";
  if (upper.includes("REPEAT") || upper.includes("유급")) return "유급";
  if (upper.includes("UNMATCH") || upper.includes("누락")) return "매칭 누락";
  if (upper.includes("PROMOT") || upper.includes("ENROLL") || upper.includes("진급")) return "정상 진급";
  return status;
}

export function promotionStatusTone(status: string): BadgeTone {
  const upper = status.toUpperCase();
  if (upper.includes("UNMATCH") || upper.includes("DROP") || upper.includes("REPEAT")) {
    return "error";
  }
  if (upper.includes("OUT") || upper.includes("LEAVE")) return "warning";
  if (upper.includes("GRAD")) return "serenity";
  if (upper.includes("IN")) return "info";
  return "success";
}

export function formatClassLabel(
  grade: number | null,
  classNo: number | null,
  number?: number | null,
): string {
  if (!grade || !classNo) return "—";
  return number ? `${grade}학년 ${classNo}반 ${number}번` : `${grade}학년 ${classNo}반`;
}

import type { BadgeTone } from "@/components/ui/badge";

export type StudentChange = {
  key: string;
  name: string;
  /** 2026 학적. 새로 들어온 학생은 없다. */
  current?: string;
  /** 2027 반편성. 학교를 떠나거나 쉬는 학생은 없다. */
  next?: string;
  verdict: "전입" | "전출" | "유급" | "휴학" | "매칭 누락";
};

export const verdictTone: Record<StudentChange["verdict"], BadgeTone> = {
  전입: "info",
  전출: "warning",
  유급: "error",
  휴학: "warning",
  "매칭 누락": "error",
};

/** 표에 보일 2027 반편성 */
export function nextClassOf({ next, verdict }: StudentChange) {
  return next ?? (verdict === "매칭 누락" ? "미지정" : "—");
}

export const changes: StudentChange[] = [
  {
    key: "STU-2025-014",
    name: "이준혁",
    current: "1학년 2반 08번",
    next: "2학년 1반 05번",
    verdict: "전입",
  },
  { key: "STU-2025-089", name: "박하은", current: "1학년 4반 19번", verdict: "전출" },
  {
    key: "STU-2024-032",
    name: "정우진",
    current: "2학년 1반 04번",
    next: "2학년 1반 04번",
    verdict: "유급",
  },
  { key: "STU-2024-067", name: "송민재", current: "2학년 3반 11번", verdict: "휴학" },
  { key: "STU-2025-102", name: "한지우", next: "2학년 2반 17번", verdict: "전입" },
  { key: "STU-2024-045", name: "윤서아", current: "2학년 2반 03번", verdict: "매칭 누락" },
  { key: "STU-2025-058", name: "강태오", current: "1학년 1반 15번", verdict: "전출" },
  { key: "STU-2024-091", name: "조예린", current: "2학년 4반 21번", verdict: "매칭 누락" },
];

import type { PointType } from "@/lib/api/endpoints/points";

/** 상점은 +, 벌점은 −로 적는다. 서버가 벌점을 양수로 주든 음수로 주든 같게 보인다. */
export function formatPoints(type: PointType, points: number) {
  return `${type === "MERIT" ? "+" : "−"}${Math.abs(points)}`;
}

export const pointLabel = { MERIT: "상점", DEMERIT: "벌점" } as const;

export const pointTone = { MERIT: "primary", DEMERIT: "error" } as const;

export const pointTextClass = { MERIT: "text-primary", DEMERIT: "text-error" } as const;

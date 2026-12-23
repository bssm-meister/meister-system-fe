export type PointKind = "상점" | "벌점";

export type PointRecord = {
  id: string;
  /** 발생일 (YYYY.MM.DD) */
  date: string;
  name: string;
  studentId: string;
  kind: PointKind;
  item: string;
  /** 부호 없는 점수. 벌점인지는 kind로 구분한다. */
  points: number;
  grantedBy: string;
};

export function formatPoints(kind: PointKind, points: number) {
  return `${kind === "상점" ? "+" : "−"}${points}`;
}

export const kindTone = { 상점: "primary", 벌점: "error" } as const;

export const kindTextClass = { 상점: "text-primary", 벌점: "text-error" } as const;

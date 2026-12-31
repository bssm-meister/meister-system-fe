import type { PointType } from "@/lib/api/endpoints/points";

/** 상점은 +, 벌점은 −로 적는다. 서버가 벌점을 양수로 주든 음수로 주든 같게 보인다. */
export function formatPoints(type: PointType, points: number) {
  return `${type === "MERIT" ? "+" : "−"}${Math.abs(points)}`;
}

export const pointLabel = { MERIT: "상점", DEMERIT: "벌점" } as const;

export const pointTone = { MERIT: "primary", DEMERIT: "error" } as const;

export const pointTextClass = { MERIT: "text-primary", DEMERIT: "text-error" } as const;

/** 순벌점이 이 점수가 되면 담임·부담임 선생님께 알림이 간다. */
export const netDemeritAlertLevels = [10, 20];

type PointRule = { type: PointType; points: number };

/** 같은 점수끼리 묶어 점수가 큰 것부터 늘어놓는다. */
export function groupRulesByPoints<T extends PointRule>(
  rules: T[],
  type: PointType,
): Array<{ points: number; rules: T[] }> {
  const groups = new Map<number, T[]>();
  for (const rule of rules) {
    if (rule.type !== type) continue;
    const points = Math.abs(rule.points);
    groups.set(points, [...(groups.get(points) ?? []), rule]);
  }
  return [...groups]
    .map(([points, group]) => ({ points, rules: group }))
    .sort((a, b) => b.points - a.points);
}

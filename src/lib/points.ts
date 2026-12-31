import type { PointType, RuleView } from "@/lib/api/endpoints/points";

/** 상점은 +, 벌점은 −로 적는다. 서버가 벌점을 양수로 주든 음수로 주든 같게 보인다. */
export function formatPoints(type: PointType, points: number) {
  return `${type === "MERIT" ? "+" : "−"}${Math.abs(points)}`;
}

const RANGE_RE = /(\d+(?:\.\d+)?)\s*[~∼–]\s*(\d+(?:\.\d+)?)\s*점?/;
const EXTRA_RE = /최대\s*(\d+(?:\.\d+)?)\s*점\s*(?:까지)?\s*추가/;
const PER_PERIOD_RE = /교시당\s*(\d+(?:\.\d+)?)\s*점/;

export type RulePointOptions = {
  options: number[];
  hint: string;
};

/** 규정 설명의 범위/추가/교시당 표기에서 선택 가능한 점수 목록(양수 절대값)을 뽑는다. */
export function parseRulePointOptions(rule: Pick<RuleView, "points" | "description">): RulePointOptions | null {
  const desc = rule.description ?? "";
  if (!desc) return null;
  const base = Math.abs(rule.points);

  const rangeMatch = RANGE_RE.exec(desc);
  if (rangeMatch) {
    let lo = Number(rangeMatch[1]);
    let hi = Number(rangeMatch[2]);
    if (lo > hi) [lo, hi] = [hi, lo];
    if (lo > 0 && hi > lo) {
      const step = Number.isInteger(lo) && Number.isInteger(hi) ? 1 : 0.5;
      const options: number[] = [];
      for (let v = lo; v <= hi + 1e-9; v += step) options.push(Number(v.toFixed(2)));
      return { options, hint: `${lo}~${hi}점 범위에서 선택하세요.` };
    }
  }

  const extraMatch = EXTRA_RE.exec(desc);
  if (extraMatch) {
    const extra = Number(extraMatch[1]);
    if (extra > 0) {
      const step = Number.isInteger(base) && Number.isInteger(extra) ? 1 : 0.5;
      const options: number[] = [];
      for (let v = base; v <= base + extra + 1e-9; v += step) options.push(Number(v.toFixed(2)));
      return { options, hint: `기본 ${base}점 (중대사안 회부 후 최대 +${extra}점)` };
    }
  }

  const periodMatch = PER_PERIOD_RE.exec(desc);
  if (periodMatch) {
    const unit = Number(periodMatch[1]);
    if (unit > 0) {
      const options = Array.from({ length: 8 }, (_, idx) => Number((unit * (idx + 1)).toFixed(2)));
      return { options, hint: `교시당 ${unit}점 (${options.length}교시까지)` };
    }
  }

  return null;
}

export const pointLabel = { MERIT: "상점", DEMERIT: "벌점" } as const;

export const pointTone = { MERIT: "primary", DEMERIT: "error" } as const;

export const pointTextClass = { MERIT: "text-primary", DEMERIT: "text-error" } as const;

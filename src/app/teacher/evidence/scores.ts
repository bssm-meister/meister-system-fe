import {
  mapCriteriaAreas,
  toScoringTypeCode,
  type ScoringTypeCode,
} from "@/app/admin/criteria/areas";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";
import { criteriaApi, parseNormalizedNumber, useAcademicYear } from "@/lib/api";
import type { SubmissionDetailView } from "@/lib/api/endpoints/submissions";

/** 항목의 만점을 모를 때 서버가 받는 가장 큰 점수 */
export const SCORE_LIMIT = 999.99;

const nameKey = (area: string, item: string) => `${area}\n${item}`;

export type CriteriaItemScoreMeta = {
  maxScore: number | null;
  scoringType: ScoringTypeCode;
  ruleConfig: Record<string, unknown> | null;
};

/**
 * 인증 기준에 적힌 항목별 만점 및 배점 규칙. 기준을 불러오지 못했거나 기준에 없는 항목이면 null을 돌려주며,
 * 이때는 만점을 지어내지 않고 안내하지 않는다.
 */
export function useMaxScores() {
  const { year } = useAcademicYear();
  const { data, isLoading } = useKeyedLoad(`criteria:${year}`, async () => {
    const tree = await criteriaApi.getTree({ year, include_inactive: true });
    const byId = new Map<number, number>();
    const byName = new Map<string, number | null>();
    const metaById = new Map<number, CriteriaItemScoreMeta>();
    for (const area of mapCriteriaAreas(tree.areas)) {
      for (const item of area.items) {
        const itemMax = item.max_score > 0 ? item.max_score : null;
        metaById.set(item.item_id, {
          maxScore: itemMax,
          scoringType: item.scoring_type,
          ruleConfig: item.rule_config,
        });
        if (!(item.max_score > 0)) continue;
        byId.set(item.item_id, item.max_score);
        const key = nameKey(area.name, item.name);
        // 학년마다 이름이 같고 만점이 다른 항목은 이름만으로 가릴 수 없다.
        const known = byName.get(key);
        byName.set(key, known === undefined || known === item.max_score ? item.max_score : null);
      }
    }
    return { byId, byName, metaById };
  });

  return {
    isLoading,
    ofItem: (itemId: number): number | null => data?.byId.get(itemId) ?? null,
    ofName: (area: string, item: string | null): number | null =>
      (item && data?.byName.get(nameKey(area, item))) || null,
    ofItemMeta: (itemId: number): CriteriaItemScoreMeta | null =>
      data?.metaById.get(itemId) ?? null,
  };
}

export type DetailWithScoring = SubmissionDetailView & {
  scoring_type?: number | string | null;
  rule_config?: Record<string, unknown> | null;
  achieved_value?: string | null;
};

/** 증빙 하나의 만점과 배점 규칙. 상세에 없는 값은 인증 기준에서 채운다. */
export function resolveItemMeta(
  detail: SubmissionDetailView | null,
  maxScores: ReturnType<typeof useMaxScores>,
): CriteriaItemScoreMeta | null {
  if (!detail) return null;
  const fallback = maxScores.ofItemMeta(detail.item_id);
  const ext = detail as DetailWithScoring;
  const scoringType =
    ext.scoring_type !== undefined && ext.scoring_type !== null
      ? toScoringTypeCode(ext.scoring_type)
      : (fallback?.scoringType ?? null);
  const ruleConfig = ext.rule_config ?? fallback?.ruleConfig ?? null;
  const maxScore = fallback?.maxScore ?? maxScores.ofItem(detail.item_id);
  if (scoringType === null) return null;
  return { maxScore, scoringType, ruleConfig };
}

/** 입력한 점수가 잘못되었으면 이유를, 괜찮으면 null을 돌려준다. */
export function checkScore(text: string, max: number | null): string | null {
  const score = parseNormalizedNumber(text);
  if (Number.isNaN(score)) return "점수를 입력해 주세요.";
  const limit = max ?? SCORE_LIMIT;
  if (score < 0 || score > limit) return `점수는 0점 이상 ${limit}점 이하로 입력해 주세요.`;
  return null;
}

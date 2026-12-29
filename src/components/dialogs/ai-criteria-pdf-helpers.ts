import type { GeneratedCriteriaScoringType } from "../../lib/api/endpoints/ai.ts";

const MAX_SCORE_PATTERN = /^\d+(\.\d{1,2})?$/;

function toValidNumber(value: unknown): number | null {
  if (typeof value === "boolean" || value === null || value === undefined || value === "") {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function isValidMaxScoreInput(raw: string): boolean {
  const trimmed = raw.trim();
  if (!MAX_SCORE_PATTERN.test(trimmed)) {
    return false;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 999.99;
}

export function normalizeAiDraftRuleConfig(
  scoringType: GeneratedCriteriaScoringType,
  maxScore: number,
  prevRuleConfig?: Record<string, unknown> | null,
): Record<string, unknown> {
  const safeMax = Number.isFinite(maxScore) && maxScore >= 0 ? Number(maxScore.toFixed(2)) : 0;
  const prev = prevRuleConfig && typeof prevRuleConfig === "object" ? prevRuleConfig : {};

  if (scoringType === 1) {
    const prevType = typeof prev.type === "string" ? prev.type.trim().toUpperCase() : "";
    const prevScore = toValidNumber(prev.score ?? prev.fixed_score);
    const canPreserveScore =
      (!prevType || prevType === "FIXED") &&
      prevScore !== null &&
      prevScore >= 0 &&
      prevScore <= safeMax;
    return {
      type: "FIXED",
      score: canPreserveScore ? prevScore : safeMax,
    };
  }

  if (scoringType === 3) {
    const candidateRows = Array.isArray(prev.table)
      ? prev.table
      : Array.isArray(prev.brackets)
        ? prev.brackets
        : [];
    const validRows = candidateRows.filter(
      (row): row is Record<string, unknown> =>
        Boolean(row) && typeof row === "object" && !Array.isArray(row),
    );
    return {
      type: "LOOKUP_TABLE",
      table: validRows.length > 0 ? validRows : [{ label: "기본", score: safeMax }],
    };
  }

  const prevUnit = toValidNumber(prev.unit_score ?? prev.unit_rate);
  return {
    type: "HOURLY_ACCUMULATED",
    unit_score: prevUnit !== null && prevUnit > 0 ? prevUnit : 0.3,
    max_score: safeMax,
  };
}

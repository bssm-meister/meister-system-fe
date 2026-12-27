export const SCORING_TYPE_BY_CODE = {
  1: "FIXED",
  2: "TIERED_DECAY",
  3: "LOOKUP_TABLE",
  4: "HOURLY_ACCUMULATED",
  5: "COUNT_BASED",
  6: "WEIGHTED_SUM",
  7: "PERCENTILE_RANK",
  8: "MANUAL_RUBRIC",
} as const;

export type ScoringTypeCode = keyof typeof SCORING_TYPE_BY_CODE;
export type ScoringType = (typeof SCORING_TYPE_BY_CODE)[ScoringTypeCode];

export const scoringTypes = Object.values(SCORING_TYPE_BY_CODE) as ScoringType[];

export const SCORING_CODE_BY_NAME: Record<ScoringType, ScoringTypeCode> = {
  FIXED: 1,
  TIERED_DECAY: 2,
  LOOKUP_TABLE: 3,
  HOURLY_ACCUMULATED: 4,
  COUNT_BASED: 5,
  WEIGHTED_SUM: 6,
  PERCENTILE_RANK: 7,
  MANUAL_RUBRIC: 8,
};

export function toScoringTypeCode(value: number | string | undefined | null): ScoringTypeCode {
  if (typeof value === "number" && value >= 1 && value <= 8) {
    return value as ScoringTypeCode;
  }
  if (typeof value === "string") {
    const trimmed = value.trim().toUpperCase() as ScoringType;
    if (trimmed in SCORING_CODE_BY_NAME) {
      return SCORING_CODE_BY_NAME[trimmed];
    }
    const parsed = Number(value);
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 8) {
      return parsed as ScoringTypeCode;
    }
  }
  return 1;
}

export function toScoringTypeName(value: number | string | undefined | null): ScoringType {
  return SCORING_TYPE_BY_CODE[toScoringTypeCode(value)];
}

export type RuleTableRow = {
  label: string;
  score: number;
  min?: number;
  max?: number;
};

/**
 * rule_config.table은 BE 스키마(validate_rule_config)상 반드시 list[dict]여야 한다.
 * 레거시 object map({ "대상": 40 })이 내려와도 list[dict]로 정규화한다.
 */
export function normalizeRuleTable(raw: unknown): RuleTableRow[] {
  if (Array.isArray(raw)) {
    return raw
      .filter((row): row is Record<string, unknown> => !!row && typeof row === "object")
      .map((row, index) => ({
        label: String(row.label ?? row.level ?? row.grade ?? row.name ?? `구간 ${index + 1}`),
        score: Number(row.score ?? row.points ?? 0),
        ...(row.min !== undefined && row.min !== null ? { min: Number(row.min) } : {}),
        ...(row.max !== undefined && row.max !== null ? { max: Number(row.max) } : {}),
      }));
  }
  if (raw && typeof raw === "object") {
    return Object.entries(raw as Record<string, unknown>).map(([label, score]) => ({
      label,
      score: Number(score ?? 0),
    }));
  }
  return [];
}

/** 회차별 반영 비율 문자열("100 · 50 · 25" 또는 "100, 50")을 rates 숫자 배열로 변환한다. */
export function parseRatesInput(input: string): number[] {
  return input
    .split(/[·,\s/]+/)
    .map((token) => Number(token.trim()))
    .filter((value) => Number.isFinite(value) && value >= 0);
}

export function formatRates(config: Record<string, unknown> | null | undefined): string {
  const rates = config?.rates;
  if (Array.isArray(rates) && rates.length > 0) {
    return rates.map((value) => String(value)).join(" · ");
  }
  return "100";
}

export type CriteriaItemModel = {
  item_id: number;
  area_id: number;
  name: string;
  target_grade: number;
  scoring_type: ScoringTypeCode;
  max_score: number;
  requires_evidence: boolean;
  is_active: boolean;
  rule_config: Record<string, unknown> | null;
};

export type CriteriaAreaModel = {
  area_id: number;
  name: string;
  ratio: number | null;
  max_score: number;
  description?: string | null;
  items: CriteriaItemModel[];
};

/** 영역 만점에 대한 기본 등급별 최저 비율 (API 급간 미설정 시 폴백 미리보기용) */
const defaultGradeCutoffs = [
  { grade: "S", ratio: 0.9 },
  { grade: "A", ratio: 0.8 },
  { grade: "B", ratio: 0.7 },
];

export function describeGradeBands(
  max: number,
  threshold?: {
    s_threshold_pct: number;
    a_threshold_pct: number;
    b_threshold_pct: number;
    s_min_score?: number | null;
    a_min_score?: number | null;
    b_min_score?: number | null;
  } | null,
) {
  if (threshold) {
    const hasRaw =
      threshold.s_min_score != null &&
      threshold.a_min_score != null &&
      threshold.b_min_score != null;
    const s = hasRaw ? threshold.s_min_score! : Math.round((max * threshold.s_threshold_pct) / 100);
    const a = hasRaw ? threshold.a_min_score! : Math.round((max * threshold.a_threshold_pct) / 100);
    const b = hasRaw ? threshold.b_min_score! : Math.round((max * threshold.b_threshold_pct) / 100);
    const suffix = hasRaw ? "원점수" : `백분율 ${threshold.s_threshold_pct}/${threshold.a_threshold_pct}/${threshold.b_threshold_pct}%`;
    return `S ${s}점 이상 · A ${a}점 이상 · B ${b}점 이상 · 미달성 ${b}점 미만 (${suffix})`;
  }
  const bands = defaultGradeCutoffs.map(
    ({ grade, ratio }) => `${grade} ${Math.round(max * ratio)}점 이상`,
  );
  const lowest = Math.round(max * defaultGradeCutoffs[defaultGradeCutoffs.length - 1].ratio);
  return [...bands, `미달성 ${lowest}점 미만`].join(" · ");
}

/** BE 응답의 area_name / name 호환 파싱 */
export function mapCriteriaAreas(
  rawAreas: Array<Record<string, unknown>> | undefined,
): CriteriaAreaModel[] {
  if (!Array.isArray(rawAreas)) return [];
  return rawAreas.map((raw) => {
    const areaId = Number(raw.area_id ?? 0);
    const rawItems = Array.isArray(raw.items) ? (raw.items as Array<Record<string, unknown>>) : [];
    return {
      area_id: areaId,
      name: String(raw.area_name ?? raw.name ?? ""),
      ratio:
        raw.ratio !== undefined && raw.ratio !== null
          ? Number(raw.ratio)
          : raw.weight !== undefined && raw.weight !== null
            ? Number(raw.weight)
            : null,
      max_score: Number(raw.max_score ?? 0),
      description: raw.description != null ? String(raw.description) : null,
      items: rawItems.map((item) => ({
        item_id: Number(item.item_id ?? 0),
        area_id: areaId,
        name: String(item.name ?? ""),
        target_grade:
          item.target_grade !== undefined && item.target_grade !== null
            ? Number(item.target_grade)
            : 0,
        scoring_type: toScoringTypeCode(item.scoring_type as number | string | undefined),
        max_score: Number(item.max_score ?? 0),
        requires_evidence: item.requires_evidence !== false,
        is_active: item.is_active !== false,
        rule_config:
          item.rule_config && typeof item.rule_config === "object"
            ? (item.rule_config as Record<string, unknown>)
            : null,
      })),
    };
  });
}

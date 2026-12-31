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

const SCORING_CODE_BY_NAME: Record<ScoringType, ScoringTypeCode> = {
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

export const SCORING_CODES = [1, 2, 3, 4, 5, 6, 7, 8] as const satisfies ScoringTypeCode[];

export const SCORING_TYPE_LABELS: Record<ScoringTypeCode, string> = {
  1: "정해진 점수",
  2: "여러 건 내면 갈수록 적게",
  3: "구간표로 환산",
  4: "시간만큼 더하기",
  5: "건수만큼 더하기·빼기",
  6: "비중을 곱해 합산",
  7: "석차 백분위로 환산",
  8: "교사가 등급으로 평가",
};

/** 고른 유형이 점수를 어떻게 매기는지 예를 들어 적는다. */
export const SCORING_TYPE_DESCRIPTIONS: Record<ScoringTypeCode, string> = {
  1: "인정되면 언제나 같은 점수를 줍니다. 예: 자격증을 따면 10점",
  2: "점수가 높은 것부터 차례로 비율을 줄여 더합니다. 예: 10점짜리 3건을 100%·50%·25%로 반영하면 10 + 5 + 2.5 = 17.5점",
  3: "성적이나 실적이 들어가는 구간의 점수를 줍니다. 예: 80~89점이면 은상 28점",
  4: "활동 시간에 시간당 점수를 곱합니다. 예: 시간당 2점이면 5시간에 10점",
  5: "한 건마다 점수를 더하거나, 기준 점수에서 한 건마다 뺍니다. 예: 기준 20점에서 지각 1회마다 2점씩 빼기",
  6: "점수마다 비중을 곱해 더합니다. 예: 필기 80점 × 0.4 + 실기 90점 × 0.6 = 86점",
  7: "학생들 사이의 순위로 점수를 줍니다. 예: 상위 10% 안이면 100점, 30% 안이면 80점",
  8: "교사가 상·중·하 같은 등급을 고르면 등급에 정해 둔 점수를 줍니다. 예: 상 20점, 중 12점, 하 6점",
};

export function toScoringTypeLabel(value: number | string | undefined | null): string {
  return SCORING_TYPE_LABELS[toScoringTypeCode(value)];
}

export function isDesignatedHourlyItem(
  areaName?: string | null,
  itemName?: string | null,
): boolean {
  const normalizedItem = (itemName ?? "").trim();
  if (!normalizedItem) return false;
  if (normalizedItem.includes("봉사")) return true;
  const normalizedArea = (areaName ?? "").trim();
  return normalizedArea === "인성/직업의식" && normalizedItem.includes("봉사");
}

export function getAvailableScoringTypes(
  areaName?: string | null,
  itemName?: string | null,
  currentType?: ScoringTypeCode | null,
): ScoringTypeCode[] {
  const allowed: ScoringTypeCode[] = isDesignatedHourlyItem(areaName, itemName) ? [1, 3, 4] : [1, 3];
  if (currentType && !allowed.includes(currentType)) {
    return [currentType, ...allowed];
  }
  return allowed;
}

export function isStudentSubmittableArea(areaName?: string | null): boolean {
  const normalized = (areaName ?? "").replace(/\s+/g, "");
  return normalized !== "직업기초능력";
}

export function isVolunteerSubmissionItem(
  areaName?: string | null,
  item?: { name?: string | null; scoring_type?: number | string | null } | null,
): boolean {
  if (!item) return false;
  if (toScoringTypeCode(item.scoring_type) === 4) return true;
  return isDesignatedHourlyItem(areaName, item.name);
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
function normalizeRuleTable(raw: unknown): RuleTableRow[] {
  if (Array.isArray(raw)) {
    return raw
      .filter((row): row is Record<string, unknown> => !!row && typeof row === "object")
      .map((row) => ({
        label: String(row.label ?? row.level ?? row.grade ?? row.name ?? ""),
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

export function getFixedScoreValue(
  rawConfig: Record<string, unknown> | null | undefined,
  maxScore?: number | null,
): number | null {
  const raw = rawConfig?.score ?? rawConfig?.fixed_score ?? maxScore;
  if (raw === undefined || raw === null || raw === "") return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export type LookupTableOption = {
  value: string;
  label: string;
  displayText: string;
  score: number;
};

export function getLookupTableOptions(
  rawConfig: Record<string, unknown> | null | undefined,
): LookupTableOption[] {
  if (!rawConfig) return [];
  return normalizeRuleTable(rawConfig.table ?? rawConfig.brackets)
    .filter((row) => Number.isFinite(row.score))
    .map((row, idx) => {
      const trimmedLabel = row.label.trim();
      const rangeLabel =
        row.min !== undefined || row.max !== undefined
          ? `${row.min ?? ""}~${row.max ?? ""}`
          : "";
      const label = trimmedLabel || rangeLabel || `구간 ${idx + 1}`;
      return {
        value: String(idx),
        label,
        displayText: `${label} (${row.score}점)`,
        score: row.score,
      };
    });
}

/** 저장된 회차별 반영 비율을 "100 · 50 · 25"로 적는다. 정한 비율이 없으면 빈 문자열이다. */
function formatRates(config: Record<string, unknown>): string {
  const rates = config.rates ?? config.decay_rates;
  if (!Array.isArray(rates)) return "";
  return rates
    .map((value) => {
      const n = Number(value);
      if (!Number.isFinite(n)) return "";
      return String(n <= 1 ? Number((n * 100).toFixed(2)) : n);
    })
    .filter(Boolean)
    .join(" · ");
}

export type LookupRowDraft = {
  label: string;
  min: string;
  max: string;
  score: string;
};

export type WeightRowDraft = {
  key: string;
  weight: string;
};

export type PercentileRowDraft = {
  cutoff: string;
  score: string;
};

export type RubricRowDraft = {
  level: string;
  score: string;
};

export type RuleConfigDraft = {
  fixedScore: string;
  decayBaseScore: string;
  decayRatesPct: string[];
  lookupRows: LookupRowDraft[];
  hourlyUnitScore: string;
  countMode: "add" | "penalty";
  countUnitScore: string;
  countBaseScore: string;
  countPenaltyPerUnit: string;
  weightRows: WeightRowDraft[];
  weightedBaseScore: string;
  weightedBonus: string;
  percentileRows: PercentileRowDraft[];
  percentileFallbackScore: string;
  rubricRows: RubricRowDraft[];
};

function toNumStr(value: unknown, fallback = ""): string {
  if (value === undefined || value === null || value === "") return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? String(n) : fallback;
}

function parseFinite(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

export function createRuleConfigDraft(
  rawConfig: Record<string, unknown> | null | undefined,
  maxScore: number,
): RuleConfigDraft {
  const cfg = rawConfig ?? {};

  const rawRates = cfg.rates ?? cfg.decay_rates;
  const decayRatesPct =
    Array.isArray(rawRates) && rawRates.length > 0
      ? rawRates.map((v) => {
          const n = Number(v);
          if (!Number.isFinite(n) || n < 0) return "0";
          return String(n <= 1 ? Number((n * 100).toFixed(2)) : n);
        })
      : ["100", "50", "25"];

  const rawLookup = normalizeRuleTable(cfg.table ?? cfg.brackets);
  const lookupRows: LookupRowDraft[] =
    rawLookup.length > 0
      ? rawLookup.map((row) => ({
          label: row.label ?? "",
          min: row.min !== undefined ? String(row.min) : "",
          max: row.max !== undefined ? String(row.max) : "",
          score: String(row.score ?? 0),
        }))
      : [
          { label: "대상", min: "90", max: "100", score: String(maxScore || 40) },
          { label: "금상", min: "80", max: "89", score: String(Math.round((maxScore || 40) * 0.85)) },
          { label: "은상", min: "70", max: "79", score: String(Math.round((maxScore || 40) * 0.7)) },
        ];

  const countMode: "add" | "penalty" =
    cfg.penalty_per_unit !== undefined && cfg.penalty_per_unit !== null ? "penalty" : "add";

  const weightRows: WeightRowDraft[] = (() => {
    const w = cfg.weights;
    if (w && typeof w === "object" && !Array.isArray(w)) {
      const entries = Object.entries(w as Record<string, unknown>);
      if (entries.length > 0) {
        return entries.map(([key, val]) => ({ key, weight: toNumStr(val, "0") }));
      }
    }
    if (Array.isArray(w) && w.length > 0) {
      return w.map((val) => ({ key: "", weight: toNumStr(val, "0") }));
    }
    return [
      { key: "필기", weight: "0.4" },
      { key: "실기", weight: "0.6" },
    ];
  })();

  const percentileRows: PercentileRowDraft[] = (() => {
    const cutoffs = Array.isArray(cfg.cutoffs) ? cfg.cutoffs : [];
    const scores = Array.isArray(cfg.scores) ? cfg.scores : [];
    if (cutoffs.length > 0) {
      return cutoffs.map((c, idx) => ({
        cutoff: toNumStr(c, ""),
        score: toNumStr(scores[idx], "0"),
      }));
    }
    return [
      { cutoff: "10", score: String(maxScore || 100) },
      { cutoff: "30", score: String(Math.round((maxScore || 100) * 0.8)) },
      { cutoff: "60", score: String(Math.round((maxScore || 100) * 0.6)) },
    ];
  })();

  const percentileFallbackScore = (() => {
    const cutoffs = Array.isArray(cfg.cutoffs) ? cfg.cutoffs : [];
    const scores = Array.isArray(cfg.scores) ? cfg.scores : [];
    if (cutoffs.length > 0 && scores.length > cutoffs.length) {
      return toNumStr(scores[cutoffs.length], "");
    }
    return "";
  })();

  const rawRubric = Array.isArray(cfg.rubric) ? cfg.rubric : cfg.table;
  const normalizedRubric = normalizeRuleTable(rawRubric);
  const rubricRows: RubricRowDraft[] =
    normalizedRubric.length > 0
      ? normalizedRubric.map((row, idx) => ({
          level: row.label || `등급 ${idx + 1}`,
          score: String(row.score ?? 0),
        }))
      : [
          { level: "상", score: String(maxScore || 20) },
          { level: "중", score: String(Math.round((maxScore || 20) * 0.6)) },
          { level: "하", score: String(Math.round((maxScore || 20) * 0.3)) },
        ];

  return {
    fixedScore: toNumStr(cfg.score ?? cfg.fixed_score, String(maxScore || 0)),
    decayBaseScore: toNumStr(cfg.base_score, ""),
    decayRatesPct,
    lookupRows,
    hourlyUnitScore: toNumStr(cfg.unit_score ?? cfg.unit_rate, "1"),
    countMode,
    countUnitScore: toNumStr(cfg.unit_score ?? cfg.score_per_count, "1"),
    countBaseScore: toNumStr(cfg.base_score, String(maxScore || 0)),
    countPenaltyPerUnit: toNumStr(cfg.penalty_per_unit, "2"),
    weightRows,
    weightedBaseScore: toNumStr(cfg.base_score, ""),
    weightedBonus: toNumStr(cfg.bonus, ""),
    percentileRows,
    percentileFallbackScore,
    rubricRows,
  };
}

/** 가중치 항목명이 겹치면 저장할 때 한쪽 값이 사라진다. 겹치는 이름을 찾는다. */
export function findDuplicateWeightKey(draft: RuleConfigDraft): string | null {
  const keys = draft.weightRows.map((row) => row.key.trim()).filter(Boolean);
  return keys.find((key, index) => keys.indexOf(key) !== index) ?? null;
}

export function validateRuleConfigDraft(
  scoringType: ScoringTypeCode,
  draft: RuleConfigDraft,
): string | null {
  if (scoringType === 1) {
    const score = parseFinite(draft.fixedScore);
    if (score === null || score < 0) {
      return "고정 부여 점수는 0 이상의 숫자여야 합니다.";
    }
    return null;
  }
  if (scoringType === 2) {
    const rates = draft.decayRatesPct.map(parseFinite);
    // 1을 넘는 비율은 다시 읽을 때 퍼센트 값으로 해석되므로 100%까지만 받는다.
    if (rates.length === 0 || rates.some((v) => v === null || v < 0 || v > 100)) {
      return "회차별 반영 비율(%)을 0 ~ 100 사이의 숫자로 1개 이상 입력하세요.";
    }
    if (draft.decayBaseScore.trim() && (parseFinite(draft.decayBaseScore) ?? -1) < 0) {
      return "기본 점수는 0 이상의 숫자여야 합니다.";
    }
    return null;
  }
  if (scoringType === 3) {
    const active = draft.lookupRows.filter(
      (r) => r.label.trim() || r.min.trim() || r.max.trim() || r.score.trim(),
    );
    if (active.length === 0) {
      return "배점 구간을 1개 이상 추가하세요.";
    }
    for (let i = 0; i < active.length; i += 1) {
      const r = active[i];
      const sc = parseFinite(r.score);
      if (sc === null || sc < 0) {
        return `구간 ${i + 1}의 배점은 0 이상의 숫자여야 합니다.`;
      }
      const min = parseFinite(r.min);
      const max = parseFinite(r.max);
      if (r.min.trim() && min === null) return `구간 ${i + 1}의 최소값이 올바르지 않습니다.`;
      if (r.max.trim() && max === null) return `구간 ${i + 1}의 최대값이 올바르지 않습니다.`;
      if (min !== null && max !== null && min > max) {
        return `구간 ${i + 1}의 최소값이 최대값보다 클 수 없습니다.`;
      }
    }
    return null;
  }
  if (scoringType === 4) {
    const unit = parseFinite(draft.hourlyUnitScore);
    if (unit === null || unit < 0) {
      return "시간당 배점은 0 이상의 숫자여야 합니다.";
    }
    return null;
  }
  if (scoringType === 5) {
    if (draft.countMode === "penalty") {
      const base = parseFinite(draft.countBaseScore);
      const pen = parseFinite(draft.countPenaltyPerUnit);
      if (base === null || base < 0) return "기준 점수는 0 이상의 숫자여야 합니다.";
      if (pen === null || pen < 0) return "건당 감점은 0 이상의 숫자여야 합니다.";
    } else {
      const unit = parseFinite(draft.countUnitScore);
      if (unit === null || unit < 0) return "건당 가산 점수는 0 이상의 숫자여야 합니다.";
    }
    return null;
  }
  if (scoringType === 6) {
    const active = draft.weightRows.filter((r) => r.key.trim() || r.weight.trim());
    const hasKeys = active.some((r) => r.key.trim().length > 0);
    const duplicateKey = findDuplicateWeightKey(draft);
    if (duplicateKey) return `중복된 가중치 항목명이 있습니다: ${duplicateKey}`;
    for (let i = 0; i < active.length; i += 1) {
      const r = active[i];
      if (hasKeys && !r.key.trim()) {
        return `가중치 ${i + 1}의 항목명을 입력하세요.`;
      }
      const w = parseFinite(r.weight);
      if (w === null || w < 0) {
        return `가중치 ${i + 1}의 값은 0 이상의 숫자여야 합니다.`;
      }
    }
    if (draft.weightedBaseScore.trim() && parseFinite(draft.weightedBaseScore) === null) {
      return "기본 점수가 올바르지 않습니다.";
    }
    if (draft.weightedBonus.trim() && parseFinite(draft.weightedBonus) === null) {
      return "가산점이 올바르지 않습니다.";
    }
    return null;
  }
  if (scoringType === 7) {
    const active = draft.percentileRows.filter((r) => r.cutoff.trim() || r.score.trim());
    if (active.length === 0) {
      return "백분위 구간을 1개 이상 입력하세요.";
    }
    for (let i = 0; i < active.length; i += 1) {
      const cutoff = parseFinite(active[i].cutoff);
      const score = parseFinite(active[i].score);
      if (cutoff === null || cutoff <= 0 || cutoff > 100) {
        return `백분위 ${i + 1} 기준은 0 초과 ~ 100 이하 숫자여야 합니다.`;
      }
      if (score === null || score < 0) {
        return `백분위 ${i + 1} 부여 점수는 0 이상의 숫자여야 합니다.`;
      }
    }
    if (
      draft.percentileFallbackScore.trim() &&
      (parseFinite(draft.percentileFallbackScore) ?? -1) < 0
    ) {
      return "기준 초과 시 기본 점수는 0 이상의 숫자여야 합니다.";
    }
    return null;
  }
  if (scoringType === 8) {
    const active = draft.rubricRows.filter((r) => r.level.trim() || r.score.trim());
    if (active.length === 0) {
      return "등급을 1개 이상 추가하세요.";
    }
    for (let i = 0; i < active.length; i += 1) {
      if (!active[i].level.trim()) return `등급 ${i + 1}의 등급명을 입력하세요.`;
      const score = parseFinite(active[i].score);
      if (score === null || score < 0) {
        return `등급 ${i + 1}의 부여 점수는 0 이상의 숫자여야 합니다.`;
      }
    }
    return null;
  }
  return null;
}

export function buildRuleConfigFromDraft(
  scoringType: ScoringTypeCode,
  draft: RuleConfigDraft,
  maxScore: number,
): Record<string, unknown> {
  const safeMax = Number.isFinite(maxScore) ? maxScore : 0;
  const base: Record<string, unknown> = {
    type: SCORING_TYPE_BY_CODE[scoringType],
    max_score: safeMax,
  };

  if (scoringType === 1) {
    const score = parseFinite(draft.fixedScore);
    base.score = score !== null ? score : 0;
    return base;
  }

  if (scoringType === 2) {
    const baseScore = parseFinite(draft.decayBaseScore);
    if (baseScore !== null) base.base_score = baseScore;
    base.rates = draft.decayRatesPct
      .map(parseFinite)
      .filter((v): v is number => v !== null && v >= 0)
      .map((pct) => Number((pct / 100).toFixed(4)));
    return base;
  }

  if (scoringType === 3) {
    base.table = draft.lookupRows
      .filter((r) => r.label.trim() || r.min.trim() || r.max.trim() || r.score.trim())
      .map((r) => {
        const entry: Record<string, unknown> = {};
        if (r.label.trim()) entry.label = r.label.trim();
        const min = parseFinite(r.min);
        const max = parseFinite(r.max);
        if (min !== null) entry.min = min;
        if (max !== null) entry.max = max;
        entry.score = parseFinite(r.score) ?? 0;
        return entry;
      });
    return base;
  }

  if (scoringType === 4) {
    base.unit_score = parseFinite(draft.hourlyUnitScore) ?? 1;
    return base;
  }

  if (scoringType === 5) {
    if (draft.countMode === "penalty") {
      base.base_score = parseFinite(draft.countBaseScore) ?? safeMax;
      base.penalty_per_unit = parseFinite(draft.countPenaltyPerUnit) ?? 0;
    } else {
      base.unit_score = parseFinite(draft.countUnitScore) ?? 1;
    }
    return base;
  }

  if (scoringType === 6) {
    const active = draft.weightRows.filter((r) => r.key.trim() || r.weight.trim());
    const hasKeys = active.some((r) => r.key.trim().length > 0);
    if (active.length > 0) {
      if (hasKeys) {
        const weights: Record<string, number> = {};
        for (const r of active) {
          const k = r.key.trim();
          if (!k) continue;
          weights[k] = parseFinite(r.weight) ?? 0;
        }
        base.weights = weights;
      } else {
        base.weights = active.map((r) => parseFinite(r.weight) ?? 0);
      }
    }
    const baseScore = parseFinite(draft.weightedBaseScore);
    const bonus = parseFinite(draft.weightedBonus);
    if (baseScore !== null) base.base_score = baseScore;
    if (bonus !== null) base.bonus = bonus;
    return base;
  }

  if (scoringType === 7) {
    const sorted = draft.percentileRows
      .map((r) => ({ cutoff: parseFinite(r.cutoff), score: parseFinite(r.score) }))
      .filter((r): r is { cutoff: number; score: number } => r.cutoff !== null && r.score !== null)
      .sort((a, b) => a.cutoff - b.cutoff);
    base.cutoffs = sorted.map((r) => r.cutoff);
    const scores = sorted.map((r) => r.score);
    const fallback = parseFinite(draft.percentileFallbackScore);
    if (fallback !== null) scores.push(fallback);
    base.scores = scores;
    return base;
  }

  if (scoringType === 8) {
    base.rubric = draft.rubricRows
      .filter((r) => r.level.trim())
      .map((r) => ({
        level: r.level.trim(),
        score: parseFinite(r.score) ?? 0,
      }));
    return base;
  }

  return base;
}

/** 저장된 배점 규칙을 한 줄로 적는다. 정한 규칙이 없으면 빈 문자열이다. */
export function summarizeRuleConfig(
  scoringType: ScoringTypeCode,
  rawConfig: Record<string, unknown> | null | undefined,
  maxScore?: number,
): string {
  const cfg = rawConfig ?? {};
  if (scoringType === 1) {
    const fixed = cfg.score ?? cfg.fixed_score;
    return fixed !== undefined && fixed !== null ? `고정 ${Number(fixed)}점` : "";
  }
  if (scoringType === 2) {
    const rates = formatRates(cfg);
    return rates ? `높은 점수부터 ${rates}% 반영` : "";
  }
  if (scoringType === 3) {
    return summarizeRows(
      normalizeRuleTable(cfg.table ?? cfg.brackets).map((row, idx) => {
        const range =
          row.min !== undefined || row.max !== undefined
            ? `${row.min ?? ""}~${row.max ?? ""}`
            : row.label || `구간 ${idx + 1}`;
        return `${range} ${row.score}점`;
      }),
    );
  }
  if (scoringType === 4) {
    const unit = cfg.unit_score ?? cfg.unit_rate;
    return unit !== undefined && unit !== null ? `시간당 ${Number(unit)}점` : "";
  }
  if (scoringType === 5) {
    if (cfg.penalty_per_unit !== undefined && cfg.penalty_per_unit !== null) {
      const base = cfg.base_score ?? maxScore ?? 0;
      return `기준 ${Number(base)}점 · 건당 -${Number(cfg.penalty_per_unit)}점`;
    }
    const unit = cfg.unit_score ?? cfg.score_per_count;
    return unit !== undefined && unit !== null ? `건당 +${Number(unit)}점` : "";
  }
  if (scoringType === 6) {
    const w = cfg.weights;
    if (w && typeof w === "object" && !Array.isArray(w)) {
      const entries = Object.entries(w as Record<string, unknown>);
      if (entries.length > 0) {
        return `비중 ${entries.map(([k, v]) => `${k} ${Number(v)}`).join(" · ")}`;
      }
    }
    if (Array.isArray(w) && w.length > 0) {
      return `가중치 ${w.map((v) => Number(v)).join(" · ")}`;
    }
    const bonus = cfg.bonus;
    return bonus !== undefined && bonus !== null ? `가산 +${Number(bonus)}점` : "";
  }
  if (scoringType === 7) {
    const cutoffs = Array.isArray(cfg.cutoffs) ? cfg.cutoffs : [];
    const scores = Array.isArray(cfg.scores) ? cfg.scores : [];
    return summarizeRows(
      cutoffs.map(
        (c, idx) =>
          `상위 ${Number(c)}% ${scores[idx] !== undefined ? Number(scores[idx]) : "?"}점`,
      ),
    );
  }
  return summarizeRows(
    normalizeRuleTable(cfg.rubric ?? cfg.table).map(
      (row, idx) => `${row.label || `등급 ${idx + 1}`} ${row.score}점`,
    ),
  );
}

function summarizeRows(rows: string[]): string {
  const preview = rows.slice(0, 3).join(" / ");
  return rows.length > 3 ? `${preview} 외 ${rows.length - 3}` : preview;
}

export type RuleRow = { label: string; value: string };

function formatRange(min?: number, max?: number): string {
  if (min !== undefined && max !== undefined) return `${min}~${max}`;
  if (min !== undefined) return `${min} 이상`;
  return max !== undefined ? `${max} 이하` : "";
}

/** 저장된 배점 규칙을 줄마다 나눠 표로 보일 수 있게 한다. 정한 규칙이 없으면 빈 배열이다. */
export function describeRuleRows(
  scoringType: ScoringTypeCode,
  rawConfig: Record<string, unknown> | null | undefined,
): RuleRow[] {
  const cfg = rawConfig ?? {};
  const toNumber = (value: unknown) => {
    if (value === undefined || value === null || value === "") return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  };
  const row = (label: string, value: number | null, format: (n: number) => string): RuleRow[] =>
    value === null ? [] : [{ label, value: format(value) }];
  const points = (n: number) => `${n}점`;

  switch (scoringType) {
    case 1:
      return row("인정되면", toNumber(cfg.score ?? cfg.fixed_score), points);
    case 2:
      return formatRates(cfg)
        .split(" · ")
        .filter(Boolean)
        .map((rate, idx) => ({
          label: idx === 0 ? "점수가 가장 높은 것" : `${idx + 1}번째로 높은 것`,
          value: `${rate}%`,
        }));
    case 3:
      return normalizeRuleTable(cfg.table ?? cfg.brackets).map((item, idx) => {
        const range = formatRange(item.min, item.max);
        const name = item.label.trim();
        return {
          label: name && range ? `${name} (${range})` : name || range || `구간 ${idx + 1}`,
          value: points(item.score),
        };
      });
    case 4:
      return row("1시간마다", toNumber(cfg.unit_score ?? cfg.unit_rate), points);
    case 5: {
      const penalty = toNumber(cfg.penalty_per_unit);
      if (penalty === null) {
        return row("1건마다", toNumber(cfg.unit_score ?? cfg.score_per_count), (n) => `+${n}점`);
      }
      return [
        ...row("기준 점수", toNumber(cfg.base_score), points),
        { label: "1건마다", value: `−${penalty}점` },
      ];
    }
    case 6: {
      const weights = cfg.weights && typeof cfg.weights === "object" ? cfg.weights : {};
      const named = !Array.isArray(weights);
      return [
        ...Object.entries(weights).flatMap(([key, value], idx) =>
          row(named ? key : `${idx + 1}번째 점수`, toNumber(value), (n) => `× ${n}`),
        ),
        ...row("기본 점수", toNumber(cfg.base_score), points),
        ...row("가산점", toNumber(cfg.bonus), (n) => `+${n}점`),
      ];
    }
    case 7: {
      const cutoffs = Array.isArray(cfg.cutoffs) ? cfg.cutoffs : [];
      const scores = Array.isArray(cfg.scores) ? cfg.scores : [];
      return [
        ...cutoffs.flatMap((cutoff, idx) =>
          row(`상위 ${Number(cutoff)}% 이내`, toNumber(scores[idx]), points),
        ),
        ...row("그 밖", cutoffs.length > 0 ? toNumber(scores[cutoffs.length]) : null, points),
      ];
    }
    default:
      return normalizeRuleTable(cfg.rubric ?? cfg.table).map((item, idx) => ({
        label: item.label || `등급 ${idx + 1}`,
        value: points(item.score),
      }));
  }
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

export function describeGradeBands(
  max: number,
  threshold: {
    s_threshold_pct: number;
    a_threshold_pct: number;
    b_threshold_pct: number;
    s_min_score?: number | null;
    a_min_score?: number | null;
    b_min_score?: number | null;
  },
) {
  const { s_min_score, a_min_score, b_min_score } = threshold;
  const hasRaw = s_min_score != null && a_min_score != null && b_min_score != null;
  const toScore = (pct: number) => Number(((max * pct) / 100).toFixed(2));
  const s = hasRaw ? s_min_score : toScore(threshold.s_threshold_pct);
  const a = hasRaw ? a_min_score : toScore(threshold.a_threshold_pct);
  const b = hasRaw ? b_min_score : toScore(threshold.b_threshold_pct);
  return `S ${s}점 이상 · A ${a}점 이상 · B ${b}점 이상 · 미달성 ${b}점 미만`;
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

/**
 * rule_config에 메타 키(rule_type, legacy_type 등)만 있고 실제 배점 규칙 값이 없는지 판별합니다.
 * 편집창에서 저장값과 기본 초안값을 구분해 안내하기 위해 사용합니다.
 */
export function hasConfiguredRuleEntries(
  scoringType: ScoringTypeCode | number | null | undefined,
  rawConfig: Record<string, unknown> | null | undefined,
): boolean {
  if (!rawConfig || typeof rawConfig !== "object") return false;
  const code = toScoringTypeCode(scoringType ?? undefined);
  const nonEmptyArray = (v: unknown) => Array.isArray(v) && v.length > 0;
  const hasNum = (v: unknown) => v !== undefined && v !== null && v !== "" && Number.isFinite(Number(v));

  switch (code) {
    case 1:
      return hasNum(rawConfig.score) || hasNum(rawConfig.fixed_score);
    case 2:
      return nonEmptyArray(rawConfig.rates) || nonEmptyArray(rawConfig.decay_rates);
    case 3:
      return nonEmptyArray(rawConfig.table) || nonEmptyArray(rawConfig.brackets);
    case 4:
      return (
        hasNum(rawConfig.points_per_hour) ||
        hasNum(rawConfig.unit_score) ||
        hasNum(rawConfig.per_hour)
      );
    case 5:
      return (
        hasNum(rawConfig.points_per_unit) ||
        hasNum(rawConfig.per_unit) ||
        hasNum(rawConfig.penalty_per_unit) ||
        hasNum(rawConfig.base_score)
      );
    case 6: {
      const w = rawConfig.weights;
      if (Array.isArray(w)) return w.length > 0;
      if (w && typeof w === "object") return Object.keys(w).length > 0;
      return false;
    }
    case 7:
      return nonEmptyArray(rawConfig.cutoffs) || nonEmptyArray(rawConfig.scores);
    case 8:
      return (
        nonEmptyArray(rawConfig.rubric) ||
        nonEmptyArray(rawConfig.levels) ||
        nonEmptyArray(rawConfig.tiers) ||
        nonEmptyArray(rawConfig.grades) ||
        (Boolean(rawConfig.rubric) &&
          typeof rawConfig.rubric === "object" &&
          !Array.isArray(rawConfig.rubric) &&
          Object.keys(rawConfig.rubric as object).length > 0)
      );
    default: {
      const metaKeys = new Set(["type", "rule_type", "scoring_type", "legacy_type", "max_score"]);
      return Object.keys(rawConfig).some((k) => !metaKeys.has(k));
    }
  }
}

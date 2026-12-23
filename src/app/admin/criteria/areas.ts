export const scoringTypes = [
  "TIERED_DECAY",
  "LOOKUP_TABLE",
  "MANUAL_RUBRIC",
  "FIXED",
  "COUNT_BASED",
] as const;

export type ScoringType = (typeof scoringTypes)[number];

export type CriteriaItem = {
  name: string;
  type: ScoringType;
  cap: number;
  enabled: boolean;
  /** 1건 기준 점수 */
  baseScore: number;
  /** 회차별 반영 비율 (%) */
  ratios: string;
  maxCount: number;
};

export type Area = { name: string; max: number; items: CriteriaItem[] };

function item(
  name: string,
  type: ScoringType,
  cap: number,
  baseScore: number,
  maxCount: number,
  ratios = "100",
  enabled = true,
): CriteriaItem {
  return { name, type, cap, baseScore, maxCount, ratios, enabled };
}

export const initialAreas: Area[] = [
  {
    name: "직업기초능력",
    max: 90,
    items: [
      item("직업기초능력평가", "LOOKUP_TABLE", 60, 60, 1),
      item("직무 특강 이수", "COUNT_BASED", 30, 5, 6),
    ],
  },
  {
    name: "전문기술역량",
    max: 270,
    items: [
      item("국가기술자격", "TIERED_DECAY", 90, 40, 3, "100 · 50 · 25"),
      item("교내·외 대회", "LOOKUP_TABLE", 60, 40, 3),
      item("프로젝트 산출물", "MANUAL_RUBRIC", 60, 30, 2),
      item("현장 실습·산학", "FIXED", 40, 20, 2),
      item("특허·논문", "COUNT_BASED", 20, 10, 2, "100", false),
    ],
  },
  {
    name: "인성/직업의식",
    max: 180,
    items: [
      item("봉사활동", "LOOKUP_TABLE", 60, 20, 3),
      item("상벌점", "FIXED", 60, 60, 1),
      item("교내 활동", "COUNT_BASED", 60, 10, 6),
    ],
  },
  {
    name: "인문학적 소양",
    max: 180,
    items: [
      item("독서", "COUNT_BASED", 100, 10, 10),
      item("인문 교양 프로그램", "FIXED", 80, 20, 4),
    ],
  },
  {
    name: "외국어 능력",
    max: 180,
    items: [
      item("공인 어학", "LOOKUP_TABLE", 90, 90, 1),
      item("교내 외국어 경시", "LOOKUP_TABLE", 50, 25, 2),
      item("외국어 말하기 인증", "TIERED_DECAY", 40, 30, 2, "100 · 50"),
    ],
  },
];

/** 영역 만점에 대한 등급별 최저 비율 */
const gradeCutoffs = [
  { grade: "S", ratio: 0.9 },
  { grade: "A", ratio: 0.8 },
  { grade: "B", ratio: 0.7 },
];

/** "S 243점 이상 · A 216점 이상 · …" */
export function describeGradeBands(max: number) {
  const bands = gradeCutoffs.map(
    ({ grade, ratio }) => `${grade} ${Math.round(max * ratio)}점 이상`,
  );
  const lowest = Math.round(max * gradeCutoffs[gradeCutoffs.length - 1].ratio);
  return [...bands, `미달성 ${lowest}점 미만`].join(" · ");
}

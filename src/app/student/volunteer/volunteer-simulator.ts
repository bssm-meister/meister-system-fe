export const VOLUNTEER_SCORE_PER_HOUR = 0.3;
export const VOLUNTEER_MAX_RECOGNIZED_HOURS = 80;
export const VOLUNTEER_MAX_CERT_SCORE = 24;

export type VolunteerSimulationResult = {
  current_hours: number;
  additional_hours: number;
  projected_hours: number;
  recognized_hours_cap: number;
  current_recognized_hours: number;
  projected_recognized_hours: number;
  current_score: number;
  projected_score: number;
  score_delta: number;
  max_cert_score: number;
  is_saved: false;
};

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function sanitizeHours(hours: number): number {
  if (!Number.isFinite(hours) || hours <= 0) return 0;
  return round2(hours);
}

function resolveMaxHours(maxHours?: number): number {
  if (typeof maxHours === "number" && Number.isFinite(maxHours) && maxHours > 0) {
    return round2(maxHours);
  }
  return VOLUNTEER_MAX_RECOGNIZED_HOURS;
}

/** 2026 운영계획 기준: 시간당 0.3점, 학년별 만점 기준(기본 80시간 = 24점) */
export function calculateVolunteerCertScore(
  hours: number,
  maxHours: number = VOLUNTEER_MAX_RECOGNIZED_HOURS,
): number {
  const effectiveMaxHours = resolveMaxHours(maxHours);
  const maxCertScore = round2(effectiveMaxHours * VOLUNTEER_SCORE_PER_HOUR);
  const safeHours = sanitizeHours(hours);
  const recognized = Math.min(safeHours, effectiveMaxHours);
  const rawScore = (recognized * 100 * 3) / 1000;
  return Math.min(round2(rawScore), maxCertScore);
}

/**
 * neisplus.kr 등에서 확인한 추가 봉사시간을 기존 연계 봉사시간과 합산해
 * 예상 누적 봉사시간 및 인증 점수 변화를 실제 저장 없이 모의 계산한다.
 */
export function simulateVolunteerScore(
  baseHours: number,
  additionalHours: number,
  maxHours: number = VOLUNTEER_MAX_RECOGNIZED_HOURS,
): VolunteerSimulationResult {
  const effectiveMaxHours = resolveMaxHours(maxHours);
  const maxCertScore = round2(effectiveMaxHours * VOLUNTEER_SCORE_PER_HOUR);
  const currentHours = sanitizeHours(baseHours);
  const extraHours = sanitizeHours(additionalHours);
  const projectedHours = round2(currentHours + extraHours);
  const currentRecognized = Math.min(currentHours, effectiveMaxHours);
  const projectedRecognized = Math.min(projectedHours, effectiveMaxHours);
  const currentScore = calculateVolunteerCertScore(currentHours, effectiveMaxHours);
  const projectedScore = calculateVolunteerCertScore(projectedHours, effectiveMaxHours);
  const scoreDelta = round2(projectedScore - currentScore);

  return {
    current_hours: currentHours,
    additional_hours: extraHours,
    projected_hours: projectedHours,
    recognized_hours_cap: effectiveMaxHours,
    current_recognized_hours: currentRecognized,
    projected_recognized_hours: projectedRecognized,
    current_score: currentScore,
    projected_score: projectedScore,
    score_delta: scoreDelta,
    max_cert_score: maxCertScore,
    is_saved: false,
  };
}

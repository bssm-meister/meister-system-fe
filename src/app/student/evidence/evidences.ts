import type { StudentSubmissionRow } from "@/lib/api/endpoints/student";
import type { SubmissionDetailView, SubmissionLogView } from "@/lib/api/endpoints/submissions";
import { formatScore } from "@/lib/certification";

/** 학생이 적은 활동명. 없으면 평가 항목 이름으로 대신한다. */
export function evidenceTitle(
  evidence: Pick<StudentSubmissionRow, "detail" | "item_name">,
  detail?: SubmissionDetailView | null,
): string {
  return detail?.detail || evidence.detail || evidence.item_name || "제목 없는 증빙";
}

/** 영역과 항목. 제목이 이미 항목 이름이면 영역만 적는다. */
export function evidenceCategory(evidence: StudentSubmissionRow): string {
  return evidence.item_name && evidence.item_name !== evidenceTitle(evidence)
    ? `${evidence.area_name} · ${evidence.item_name}`
    : evidence.area_name;
}

export function getEvidenceStepCount(statusCode: number): number {
  switch (statusCode) {
    case 3:
    case 6:
      return 2;
    case 7:
      return 3;
    case 8:
      return 4;
    default:
      return 1;
  }
}

export function canDeleteEvidence(statusCode: number): boolean {
  return statusCode === 1 || statusCode === 2;
}

export function canResubmitEvidence(statusCode: number): boolean {
  return statusCode === 4 || statusCode === 5;
}

export function canAppealEvidence(statusCode: number): boolean {
  return statusCode === 3 || statusCode === 4;
}

export function grantedScoreLabel(score: number | null, statusCode: number): string {
  if (score !== null) return formatScore(score);
  return statusCode === 4 ? "인정되지 않음" : "아직 없음";
}

/** 보완하거나 반려된 뒤 다시 낸 기록인지 */
function isResubmission(log: SubmissionLogView): boolean {
  return (
    log.new_status_code === 1 && (log.old_status_code === 4 || log.old_status_code === 5)
  );
}

/** 몇 번째 제출인지. version은 심사할 때도 올라가므로 이력에서 센다. */
export function getSubmissionRound(logs: SubmissionLogView[]): number {
  return 1 + logs.filter(isResubmission).length;
}

const statusLogLabels: Record<number, string> = {
  1: "제출",
  2: "검토 시작",
  3: "인정완료",
  4: "반려",
  5: "보완 요청",
  6: "이의신청",
  7: "인증위원회 심의",
  8: "학교장 수여",
};

/** 처리 이력 한 줄. 서버의 처리 코드 대신 상태와 점수가 어떻게 바뀌었는지로 적는다. */
export function submissionLogLabel(log: SubmissionLogView): string {
  if (isResubmission(log)) return "다시 제출";
  const scoreChanged = log.new_score !== null && log.new_score !== log.old_score;
  if (log.old_status_code === log.new_status_code) {
    if (!scoreChanged) return "내용 변경";
    return log.old_score === null
      ? `점수 ${formatScore(log.new_score)}`
      : `점수 변경 ${formatScore(log.old_score)} → ${formatScore(log.new_score)}`;
  }
  const label = statusLogLabels[log.new_status_code] ?? "상태 변경";
  return scoreChanged ? `${label} · ${formatScore(log.new_score)}` : label;
}

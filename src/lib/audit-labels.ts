/** 감사 로그의 행위 코드를 화면에 보일 말로 바꾼다. */
const ACTION_LABELS: Record<string, string> = {
  LOGIN: "로그인",
  LOGIN_FAILED: "로그인 실패",
  LOGOUT: "로그아웃",
  ROLE_CHANGE: "직책 변경",
  DELEGATED_PERMISSION_CHANGE: "위임 권한 변경",
  ADMIN_RESET_PASSWORD: "비밀번호 초기화",
  USER_RESET_PASSWORD: "비밀번호 초기화",
  PASSWORD_CHANGE: "비밀번호 변경",
  USER_LIST: "사용자 명단 조회",
  USER_SOFT_DELETE: "계정 비활성화",
  AUDIT_LOG_VIEW: "감사 로그 조회",
  STORAGE_GC: "연결이 끊긴 첨부파일 정리",
  SYSTEM_PURGE: "보관 만료 데이터 삭제",
  PII_PURGE: "개인정보 파기",
  STATS_EXPORT: "통계 내보내기",
  NEIS_EXPORT: "나이스 자료 내보내기",
  NEIS_SYNC: "나이스 학생 동기화",
  SUBMISSION_APPROVE: "증빙 인정",
  SUBMISSION_REJECT: "증빙 반려",
};

const SUBJECT_LABELS: Record<string, string> = {
  USER: "계정",
  STUDENT: "학생",
  TEACHER: "교사",
  INVITATION: "초대 코드",
  SUBMISSION: "증빙",
  APPEAL: "이의신청",
  POINT: "상벌점",
  MERIT: "상점",
  DEMERIT: "벌점",
  RULE: "생활규정",
  MERIT_RULE: "생활규정",
  VOLUNTEER: "봉사시간",
  VOLUNTEER_PLAN: "봉사 계획",
  VOLUNTEER_RECORD: "봉사 실적",
  CRITERIA: "인증 기준",
  AREA: "인증 영역",
  ITEM: "평가 항목",
  THRESHOLD: "등급 급간",
  YEAR: "학년도",
  PROMOTION: "진급",
  ATTENDANCE: "출결",
  CERTIFICATE: "인증서",
  SCORE: "점수",
  FILE: "첨부파일",
};

const VERB_LABELS: Record<string, string> = {
  CREATE: "등록",
  UPDATE: "수정",
  CHANGE: "변경",
  DELETE: "삭제",
  RESTORE: "복구",
  REVOKE: "폐기",
  APPROVE: "승인",
  REJECT: "반려",
  CONFIRM: "확정",
  REVIEW: "심사",
  SUBMIT: "제출",
  VIEW: "조회",
  LIST: "목록 조회",
  EXPORT: "내보내기",
  IMPORT: "일괄 등록",
  UPLOAD: "업로드",
  DOWNLOAD: "내려받기",
  RECALCULATE: "재계산",
  CLOSE: "마감",
};

/** 모르는 코드는 원문 대신 "기타 활동"으로 보인다. 원문은 감사 로그의 상세에서 확인한다. */
export function auditActionLabel(code: string): string {
  const upper = code.trim().toUpperCase();
  if (ACTION_LABELS[upper]) return ACTION_LABELS[upper];

  const split = upper.lastIndexOf("_");
  const subject = SUBJECT_LABELS[upper.slice(0, split)];
  const verb = VERB_LABELS[upper.slice(split + 1)];
  return split > 0 && subject && verb ? `${subject} ${verb}` : "기타 활동";
}

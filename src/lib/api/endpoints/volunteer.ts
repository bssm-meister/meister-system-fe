import { apiDelete, apiGet, apiGetEnvelope, apiPatch, apiPost, apiPut } from "../client.ts";
import type { DownloadTicket, PageQuery } from "../types";

export type VolunteerLocationType = "INSCHOOL" | "OUTSCHOOL";
export type VolunteerCategory = "GENERAL" | "ASSISTANT";
export type AssistantType = "MEAL" | "BROADCAST" | "LIBRARY" | "ENV";
export type PlanStatus = "SUBMITTED" | "APPROVED" | "REJECTED" | "CANCELLED";

export type VerifiedExceptions = {
  verified_is_holiday?: boolean;
  verified_has_no_classes?: boolean;
  verified_special_reason?: string | null;
};

export type VolunteerPlanView = {
  plan_id: number;
  student_id: number;
  title: string;
  organization: string;
  estimated_hours?: number;
  planned_hours?: number;
  start_date: string;
  end_date: string;
  plan_content?: string | null;
  content?: string | null;
  status: PlanStatus;
  review_comment?: string | null;
  version: number;
  created_at?: string;
  [key: string]: unknown;
};

export type VolunteerPlanList = {
  total: number;
  items: VolunteerPlanView[];
};

export type VolunteerPlanReviewInput = {
  status: "APPROVED" | "REJECTED";
  review_comment?: string | null;
  version: number;
};

export type VolunteerRecordView = {
  volunteer_id?: number;
  record_id?: number;
  student_id: number;
  title: string;
  organization: string;
  activity_date: string;
  applied_hours?: number;
  requested_hours?: number;
  approved_hours?: number | null;
  location_type?: VolunteerLocationType;
  category?: VolunteerCategory;
  assistant_type?: AssistantType | null;
  status: string;
  is_disciplinary?: boolean;
  is_counted_as_volunteer?: boolean;
  review_comment?: string | null;
  version: number;
  [key: string]: unknown;
};

export type VolunteerRecordList = {
  total: number;
  items: VolunteerRecordView[];
};

export type VolunteerRecordReviewInput = VerifiedExceptions & {
  status: "APPROVED" | "REJECTED";
  version: number;
  approved_hours?: number | null;
  review_comment?: string | null;
};

export type VolunteerRecordUpdateInput = {
  version: number;
  title?: string;
  organization?: string;
  applied_hours?: number;
  approved_hours?: number;
  activity_content?: string;
  review_comment?: string | null;
};

/** BE-4c: location_type은 INSCHOOL | OUTSCHOOL 허용 (ASSISTANT는 INSCHOOL만) */
export type GrantActivityInput = VerifiedExceptions & {
  title: string;
  location_type?: VolunteerLocationType;
  category: VolunteerCategory;
  assistant_type?: AssistantType | null;
  organization: string;
  activity_date: string;
  approved_hours: number;
  activity_content: string;
};

export type RecordGrantInput = GrantActivityInput & {
  student_id: number;
};

export type RecordBatchGrantInput = GrantActivityInput & {
  student_ids: number[];
};

export type PenaltyCreateInput = {
  student_id: number;
  volunteer_hours: number;
  activity_date: string;
  reason: string;
};

/** BE-4b: 징계 봉사 일괄 등록 */
export type PenaltyBatchCreateInput = {
  student_ids: number[];
  volunteer_hours: number;
  activity_date: string;
  reason: string;
};

export type BatchGrantView = {
  total_count: number;
  success_count: number;
  failure_count: number;
  records: VolunteerRecordView[];
};

export type RecordReviewView = VolunteerRecordView & {
  student_cumulative_hours: number;
};

export type VolunteerImportErrorRow = {
  row: number;
  reason: string;
};

export type VolunteerImportPreview = {
  preview_token: string;
  total_rows: number;
  valid_rows_count: number;
  error_rows_count: number;
  errors: VolunteerImportErrorRow[];
  expires_in: number;
};

export type VolunteerImportConfirmInput = {
  preview_token: string;
  skip_errors?: boolean;
};

export type VolunteerImportResult = {
  applied_count: number;
};

export type CohortScoringPolicy = {
  attendance_base_score: number;
  attendance_absence_penalty: number;
  attendance_minor_penalty: number;
  volunteer_mode: "COMBINED" | "SPLIT";
  volunteer_combined_max_hours: number;
  volunteer_combined_rate_per_hour: number;
  volunteer_inschool_max_hours: number;
  volunteer_inschool_rate_per_hour: number;
  volunteer_outschool_max_hours: number;
  volunteer_outschool_rate_per_hour: number;
  blood_donation_mode: "COMBINED" | "SEPARATE";
  blood_donation_points_per_visit: number;
  blood_donation_max_count: number;
  green_mileage_max_score: number;
  green_mileage_full_merit_points?: number | null;
};

export function defaultCohortScoringPolicy(admissionYear: number): CohortScoringPolicy {
  if (admissionYear <= 2025) {
    return {
      attendance_base_score: 5,
      attendance_absence_penalty: 1,
      attendance_minor_penalty: 0.2,
      volunteer_mode: "SPLIT",
      volunteer_combined_max_hours: 80,
      volunteer_combined_rate_per_hour: 0.3,
      volunteer_inschool_max_hours: 50,
      volunteer_inschool_rate_per_hour: 0.2,
      volunteer_outschool_max_hours: 35,
      volunteer_outschool_rate_per_hour: 0.2,
      blood_donation_mode: "SEPARATE",
      blood_donation_points_per_visit: 1,
      blood_donation_max_count: 3,
      green_mileage_max_score: 5,
      green_mileage_full_merit_points: null,
    };
  }
  return {
    attendance_base_score: 10,
    attendance_absence_penalty: 1,
    attendance_minor_penalty: 0.2,
    volunteer_mode: "COMBINED",
    volunteer_combined_max_hours: 80,
    volunteer_combined_rate_per_hour: 0.3,
    volunteer_inschool_max_hours: 50,
    volunteer_inschool_rate_per_hour: 0.2,
    volunteer_outschool_max_hours: 35,
    volunteer_outschool_rate_per_hour: 0.2,
    blood_donation_mode: "COMBINED",
    blood_donation_points_per_visit: 1,
    blood_donation_max_count: 3,
    green_mileage_max_score: 10,
    green_mileage_full_merit_points: null,
  };
}

export type VolunteerCriteriaInput = {
  year: number;
  total_target_hours?: number;
  grade_1_target_hours?: number;
  grade_2_target_hours?: number;
  grade_3_target_hours?: number;
  weekday_max_hours?: number;
  weekday_reason_max_hours?: number;
  holiday_max_hours?: number;
  semester_assistant_max_hours?: number;
  attendance_base_score?: number;
  attendance_absence_penalty?: number;
  attendance_minor_penalty?: number;
  volunteer_cert_max_hours?: number;
  volunteer_rate_per_hour?: number;
  cohort_scoring_policies?: Record<string, CohortScoringPolicy>;
};

export type VolunteerCriteriaView = {
  year: number;
  graduation_goal_hours: number;
  grade_1_goal_hours?: number;
  grade_2_goal_hours?: number;
  grade_3_goal_hours?: number;
  weekday_daily_cap_hours: number;
  weekday_max_special_cap_hours: number;
  holiday_daily_cap_hours: number;
  assistant_semester_cap_hours: number;
  attendance_base_score?: number;
  attendance_absence_penalty?: number;
  attendance_minor_penalty?: number;
  volunteer_cert_max_hours?: number;
  volunteer_rate_per_hour?: number;
  cohort_scoring_policies?: Record<string, CohortScoringPolicy>;
};

export type AttendancePolicy = Pick<
  CohortScoringPolicy,
  "attendance_base_score" | "attendance_absence_penalty" | "attendance_minor_penalty"
>;

/** 그 해에 입학한 학생에게 적용되는 출결 배점. 기준 창에 보이는 값과 같다. */
export function attendancePolicyFor(
  criteria: VolunteerCriteriaView,
  admissionYear: number,
): AttendancePolicy {
  const fallback = defaultCohortScoringPolicy(admissionYear);
  // 입학년도별 배점을 보내지 않는 서버에서는 학년도 하나의 배점이 모두에게 적용된다.
  if (criteria.cohort_scoring_policies === undefined) {
    return {
      attendance_base_score: criteria.attendance_base_score ?? fallback.attendance_base_score,
      attendance_absence_penalty:
        criteria.attendance_absence_penalty ?? fallback.attendance_absence_penalty,
      attendance_minor_penalty:
        criteria.attendance_minor_penalty ?? fallback.attendance_minor_penalty,
    };
  }
  return criteria.cohort_scoring_policies?.[String(admissionYear)] ?? fallback;
}

/** 미인정 결석과 미인정 지각·조퇴·결과를 뺀 출결 점수. 0점 아래로는 내려가지 않는다. */
export function attendanceScore(
  policy: AttendancePolicy,
  absences: number,
  minorAbsences: number,
): number {
  const score =
    policy.attendance_base_score -
    absences * policy.attendance_absence_penalty -
    minorAbsences * policy.attendance_minor_penalty;
  return Math.round((Math.max(score, 0) + Number.EPSILON) * 100) / 100;
}

export function goalForGrade(
  criteria: VolunteerCriteriaView | null | undefined,
  grade?: number | null,
): number | null {
  if (!criteria) return null;
  if (grade === 1 && criteria.grade_1_goal_hours) return criteria.grade_1_goal_hours;
  if (grade === 2 && criteria.grade_2_goal_hours) return criteria.grade_2_goal_hours;
  if (grade === 3 && criteria.grade_3_goal_hours) return criteria.grade_3_goal_hours;
  return criteria.graduation_goal_hours || null;
}

export type VolunteerStats = {
  student_id: number;
  goal_hours: number;
  cumulative_hours: number;
  achievement_percentage: number;
  is_satisfied: boolean;
  hours_needed: number;
  by_source: Record<string, number>;
  by_semester: Array<{ year: number; semester: number | null; hours: number }>;
  hours_by_year: Record<string, number>;
  semester_assistant_hours: number;
  disciplinary_hours: number;
  target_hours?: number;
  fulfillment_rate?: number;
  is_85h_fulfilled?: boolean;
};

export type VolunteerSummaryRow = {
  student_id: number;
  name: string;
  student_number: number;
  cumulative_hours: number;
  is_satisfied: boolean;
  hours_needed: number;
};

export type VolunteerSummaryPage = {
  total: number;
  items: VolunteerSummaryRow[];
};

export type VolunteerSimulateInput = {
  additional_hours: number;
};

export type VolunteerSimulateResult = {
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

export const volunteerApi = {
  // 사전 계획서
  listPlans: (
    query?: PageQuery & {
      status?: PlanStatus;
      student_id?: number;
      year?: number;
      scope?: "mine" | "all";
    },
  ) => apiGetEnvelope<VolunteerPlanList>("/volunteer/plans", query),
  getPlan: (planId: number) => apiGet<VolunteerPlanView>(`/volunteer/plans/${planId}`),
  createPlan: (body: FormData | Record<string, unknown>) =>
    apiPost<VolunteerPlanView>("/volunteer/plans", body),
  updatePlan: (planId: number, body: FormData | Record<string, unknown>) =>
    apiPatch<VolunteerPlanView>(`/volunteer/plans/${planId}`, body),
  deletePlan: (planId: number, version?: number) =>
    apiDelete<unknown>(`/volunteer/plans/${planId}`, version !== undefined ? { query: { version } } : undefined),
  reviewPlan: (planId: number, body: VolunteerPlanReviewInput) =>
    apiPatch<VolunteerPlanView>(`/volunteer/plans/${planId}/review`, body),

  // 실적
  listRecords: (
    query?: PageQuery & {
      status?: string;
      student_id?: number;
      year?: number;
      source?: string;
      scope?: "mine" | "all";
    },
  ) => apiGetEnvelope<VolunteerRecordList>("/volunteer/records", query),
  getRecord: (recordId: number) => apiGet<VolunteerRecordView>(`/volunteer/records/${recordId}`),
  createRecord: (body: FormData | Record<string, unknown>) =>
    apiPost<VolunteerRecordView>("/volunteer/records", body),
  updateRecord: (recordId: number, body: FormData | VolunteerRecordUpdateInput | Record<string, unknown>) =>
    apiPatch<VolunteerRecordView>(`/volunteer/records/${recordId}`, body),
  deleteRecord: (recordId: number, version?: number) =>
    apiDelete<unknown>(`/volunteer/records/${recordId}`, version !== undefined ? { query: { version } } : undefined),
  reviewRecord: (recordId: number, body: VolunteerRecordReviewInput) =>
    apiPatch<RecordReviewView>(`/volunteer/records/${recordId}/review`, body),
  grantRecord: (body: RecordGrantInput) =>
    apiPost<VolunteerRecordView>("/volunteer/records/grant", body),
  batchGrantRecords: (body: RecordBatchGrantInput) =>
    apiPost<BatchGrantView>("/volunteer/records/batch-grant", body),
  issueRecordDownloadTicket: (recordId: number) =>
    apiPost<DownloadTicket>(`/volunteer/records/${recordId}/download-ticket`),

  // 징계 봉사 이수 (단건 / BE-4b 일괄)
  penaltyOffset: (body: PenaltyCreateInput) =>
    apiPost<VolunteerRecordView>("/volunteer/penalty-offset", body),
  penaltyOffsetBatch: (body: PenaltyBatchCreateInput) =>
    apiPost<BatchGrantView>("/volunteer/penalty-offset/batch", body),

  // 1365 / NEIS 엑셀 업로드
  uploadExcel: (file: File, sourceType: "1365" | "NEIS") => {
    const form = new FormData();
    form.append("file", file);
    form.append("source_type", sourceType);
    return apiPost<VolunteerImportPreview>("/volunteer/records/upload-excel", form);
  },
  confirmExcel: (body: VolunteerImportConfirmInput) =>
    apiPost<VolunteerImportResult>("/volunteer/records/upload-excel/confirm", body),

  // 통계 & 기준
  myStats: (query?: { year?: number }) => apiGet<VolunteerStats>("/volunteer/stats/me", query),
  simulate: (body: VolunteerSimulateInput) =>
    apiPost<VolunteerSimulateResult>("/volunteer/simulate", body),
  studentStats: (studentId: number, query?: { year?: number }) =>
    apiGet<VolunteerStats>(`/volunteer/stats/students/${studentId}`, query),
  summary: (
    query?: PageQuery & { year?: number; grade?: number; class_no?: number; scope?: "mine" | "all" },
  ) => apiGetEnvelope<VolunteerSummaryPage>("/volunteer/stats/summary", query),
  getCriteria: (query?: { year?: number }) =>
    apiGet<VolunteerCriteriaView>("/volunteer/criteria", query),
  updateCriteria: (body: VolunteerCriteriaInput) =>
    apiPut<VolunteerCriteriaView>("/volunteer/criteria", body),
};

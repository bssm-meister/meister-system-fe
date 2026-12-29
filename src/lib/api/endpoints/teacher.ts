import { apiGet, apiGetEnvelope, apiPost } from "../client.ts";
import type { PageQuery } from "../types";

export type TeacherDashboardQuery = {
  year?: number;
};

export type TeacherStudentSortBy = "student_number" | "score_desc" | "score_asc";

export type TeacherStudentsQuery = PageQuery & {
  year?: number;
  grade?: number;
  class_no?: number;
  search?: string;
  cert_status?: string;
  scope?: "mine" | "all";
  sort_by?: TeacherStudentSortBy;
};

export type MonthlyEvaluationQuery = {
  year?: number;
  month?: number;
  grade?: number;
  class_no?: number;
};

export type MonthlyCloseInput = {
  year: number;
  month: number;
  comment?: string | null;
};

export type TeacherDashboardView = {
  academic_year?: number;
  pending_submissions_count?: number;
  appeals_count?: number;
  pending_volunteer_plans_count?: number;
  pending_volunteer_records_count?: number;
  threshold_alert_students_count?: number;
  class_achievement_rate?: number;
};

export type TeacherStudentRow = {
  student_id: number;
  name: string;
  grade: number;
  class_no: number;
  number: number;
  total_score: number;
  cert_status: string;
  pending_submissions: number;
  net_demerit: number;
  volunteer_hours: number;
};

/** 기록이 없는 학생은 점수나 봉사시간이 빠진 채로 올 수 있다. */
export type TeacherStudentDetailView = {
  student_id: number;
  name: string;
  grade: number;
  class_num: number;
  number: number;
  total_score?: number | null;
  target_score?: number | null;
  achievement_rate?: number | null;
  area_scores?: Array<{
    area_id: number;
    area_name: string;
    score: number;
    max_score: number;
  }> | null;
  volunteer_hours?: {
    cumulative_hours?: number | null;
    is_85h_fulfilled?: boolean;
  } | null;
  net_demerit_points?: number | null;
};

export type MonthlyEvaluationView = {
  total_students?: number;
  evaluated_count?: number;
  is_closed?: boolean;
};

export const teacherApi = {
  dashboard: (query?: TeacherDashboardQuery) =>
    apiGet<TeacherDashboardView>("/teachers/dashboard", query),

  students: (query?: TeacherStudentsQuery) =>
    apiGetEnvelope<TeacherStudentRow[]>("/teachers/students", query),

  studentDetail: (studentId: number, query?: { year?: number }) =>
    apiGet<TeacherStudentDetailView>(`/teachers/students/${studentId}`, query),

  monthlyEvaluations: (query?: MonthlyEvaluationQuery) =>
    apiGet<MonthlyEvaluationView>("/teachers/evaluations/monthly", query),

  closeMonthlyEvaluation: (body: MonthlyCloseInput) =>
    apiPost<unknown>("/teachers/evaluations/monthly/close", body),
};

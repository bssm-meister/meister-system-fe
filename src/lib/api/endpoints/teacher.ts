import { apiGet, apiGetEnvelope, apiPost } from "../client";
import type { PageQuery } from "../types";

export type TeacherDashboardQuery = {
  year?: number;
};

export type TeacherStudentsQuery = PageQuery & {
  year?: number;
  grade?: number;
  class_no?: number;
  search?: string;
  cert_status?: string;
  scope?: "mine" | "all";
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

export const teacherApi = {
  dashboard: (query?: TeacherDashboardQuery) =>
    apiGet<Record<string, unknown>>("/teachers/dashboard", query),

  students: (query?: TeacherStudentsQuery) =>
    apiGetEnvelope<unknown>("/teachers/students", query),

  studentDetail: (studentId: number, query?: { year?: number }) =>
    apiGet<Record<string, unknown>>(`/teachers/students/${studentId}`, query),

  monthlyEvaluations: (query?: MonthlyEvaluationQuery) =>
    apiGet<unknown>("/teachers/evaluations/monthly", query),

  closeMonthlyEvaluation: (body: MonthlyCloseInput) =>
    apiPost<unknown>("/teachers/evaluations/monthly/close", body),
};

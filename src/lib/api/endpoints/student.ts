import { apiGet, apiGetEnvelope } from "../client";
import type { PageQuery } from "../types";

export type AnnualAreaScore = {
  area_id: number;
  name: string;
  ratio: number;
  score: number;
  max_score: number;
  grade: string;
  status: string;
  pending_count: number;
};

export type AnnualCertificationStatus = {
  year: number;
  grade: number;
  class_no: number;
  number: number;
  total_score: number;
  max_possible_score: number;
  cert_status: "달성" | "미달성" | "검토중";
  is_all_s: boolean;
  can_print_evaluation: boolean;
  unmet_areas: string[];
  pending_count: number;
  merit_total: number;
  demerit_total: number;
  net_point_total: number;
  volunteer_hours: number;
  areas: AnnualAreaScore[];
};

export type CumulativeCertificationStatus = {
  student_id: number;
  years?: AnnualCertificationStatus[];
  cumulative_score?: number | null;
  total_score?: number | null;
  cert_status?: string | null;
  status?: string | null;
  volunteer_requirement?: { completed_hours?: number | null } | null;
  [key: string]: unknown;
};

export type StudentSubmissionRow = {
  submission_id: number;
  student_id: number;
  item_id: number;
  item_name: string | null;
  /** 학생이 적은 활동명 또는 교사가 등록한 세부 내용. */
  detail?: string | null;
  achieved_value?: string | null;
  activity_date?: string | null;
  area_id: number;
  area_name: string;
  status_code: number;
  status: string;
  approval_stage: string;
  score: number | null;
  reviewer_name?: string | null;
  reviewed_at?: string | null;
  version: number;
  created_at: string;
};

export type StudentSubmissionsPage = {
  total: number;
  items: StudentSubmissionRow[];
};

export type CertificateType = "yearly" | "graduation";

export type CertificateAreaGrades = {
  job_basic: string;
  major_tech: string;
  personality: string;
  humanities: string;
  language: string;
};

export type CertificateView = {
  certificate_no: string | null;
  student_name: string;
  birth_date?: string | null;
  department?: string | null;
  grade: number;
  class_no: number;
  number: number;
  awarded_date: string | null;
  principal_name: string;
  scores: {
    job_basic: number;
    major_tech: number;
    personality: number;
    humanities: number;
    language: number;
    total: number;
  };
  area_grades?: CertificateAreaGrades | null;
};

export const studentApi = {
  certificationStatus: (studentId: number, query?: { year?: number }) =>
    apiGet<AnnualCertificationStatus>(`/students/${studentId}/certification-status`, query),

  cumulativeCertification: (studentId: number) =>
    apiGet<CumulativeCertificationStatus>(`/students/${studentId}/cumulative-certification`),

  certificate: (studentId: number, query: { type: CertificateType; year?: number }) =>
    apiGet<CertificateView>(`/students/${studentId}/certificate`, query),

  submissions: (
    studentId: number,
    query?: PageQuery & { year?: number; status_code?: number; area_id?: number },
  ) =>
    apiGetEnvelope<StudentSubmissionsPage>(`/students/${studentId}/submissions`, query),
};

import { apiDelete, apiGet, apiGetEnvelope, apiPatch, apiPost } from "../client";
import type { DownloadTicket, PageQuery } from "../types";

export type SubmissionListRow = {
  submission_id: number;
  student_id: number;
  student_name: string;
  student_number: number | null;
  area_name: string;
  item_name: string | null;
  detail: string | null;
  achieved_value?: string | null;
  activity_date: string | null;
  status: string;
  status_code: number;
  approval_stage: string;
  granted_score: number | null;
  reviewer_name?: string | null;
  reviewed_at?: string | null;
  version: number;
  created_at: string;
};

export type SubmissionLogView = {
  log_id: number;
  action_type: string;
  old_status_code: number | null;
  new_status_code: number;
  old_score: number | null;
  new_score: number | null;
  comment: string | null;
  modifier_name?: string | null;
  created_at: string;
};

export type SubmissionDetailView = {
  submission_id: number;
  student_id: number;
  item_id: number;
  item_name: string | null;
  detail: string | null;
  description: string | null;
  activity_date: string | null;
  file_path: string | null;
  original_filename: string | null;
  link_url: string | null;
  status: string;
  status_code: number;
  approval_stage: string;
  granted_score: number | null;
  teacher_comment: string | null;
  reviewer_name?: string | null;
  reviewed_at?: string | null;
  version: number;
  logs: SubmissionLogView[];
};

export type ApproveSubmissionInput = {
  score: number;
  comment?: string | null;
  version: number;
};

export type RejectSubmissionInput = {
  status_code: 4 | 5;
  comment: string;
  version: number;
};

export type UpdateScoreInput = {
  score: number;
  reason: string;
  version: number;
};

export type AppealCreateInput = {
  appeal_reason: string;
  version: number;
};

export type AppealReviewInput = {
  decision: "ACCEPTED" | "REJECTED";
  final_score?: number | null;
  review_comment: string;
  version: number;
};

export type AppealReviewView = {
  submission_id: number;
  status: "인정완료" | "반려";
  status_code: 3 | 4;
  approval_stage: string;
  granted_score: number | null;
  appeal_status: "ACCEPTED" | "REJECTED";
  version: number;
};

/** BE-3: 단건 직접 부여 (activity_date 선택 지원) */
export type DirectGrantInput = {
  student_id: number;
  item_id: number;
  score: number;
  content?: string | null;
  comment?: string | null;
  activity_date?: string | null;
};

/** BE-3: 차등 점수 일괄 부여 엔트리 */
export type BatchGrantEntry = {
  student_id?: number;
  student_uuid?: string;
  score: number;
  content?: string | null;
  activity_date?: string | null;
  comment?: string | null;
};

/** BE-3: entries 차등 모드 OR 레거시 student_ids + score 모드 */
export type BatchGrantInput = {
  item_id: number;
  activity_date?: string | null;
  content?: string | null;
  comment?: string | null;
  student_ids?: number[];
  score?: number;
  entries?: BatchGrantEntry[];
};

export type BatchGrantFailure = {
  student_id?: number | null;
  student_uuid?: string | null;
  code: string;
  message?: string;
};

export type BatchGrantResult = {
  total_count?: number;
  registered_count: number;
  failed_count: number;
  failed_student_ids?: number[];
  failures?: BatchGrantFailure[];
  [key: string]: unknown;
};

export type AwardSubmissionInput = {
  student_ids: number[];
  award_date: string;
  serial_prefix?: string;
  year?: number;
  [key: string]: unknown;
};

export type BatchConfirmEntry = {
  submission_id: number;
  score: number;
  version: number;
};

export type BatchConfirmInput = {
  entries: BatchConfirmEntry[];
  comment?: string | null;
};

export type CommitteeDeliberateInput = {
  submission_ids: number[];
  resolution: "PASSED" | "REJECTED";
  meeting_minutes?: string | null;
};

export type SubmissionListQuery = PageQuery & {
  year?: number;
  grade?: number;
  class_no?: number;
  status_code?: number;
  area_id?: number;
  approval_stage?: string;
  student_id?: number;
  search?: string;
};

export const submissionsApi = {
  list: (query?: SubmissionListQuery) =>
    apiGetEnvelope<SubmissionListRow[]>("/submissions", query),

  detail: (submissionId: number) =>
    apiGet<SubmissionDetailView>(`/submissions/${submissionId}`),

  create: (body: FormData | Record<string, unknown>) =>
    apiPost<SubmissionDetailView>("/submissions", body),

  resubmit: (submissionId: number, body: FormData | Record<string, unknown>) =>
    apiPost<unknown>(`/submissions/${submissionId}/resubmit`, body),

  remove: (submissionId: number, version?: number) =>
    apiDelete<unknown>(
      `/submissions/${submissionId}`,
      version !== undefined ? { query: { version } } : undefined,
    ),

  approve: (submissionId: number, body: ApproveSubmissionInput) =>
    apiPatch<unknown>(`/submissions/${submissionId}/approve`, body),

  reject: (submissionId: number, body: RejectSubmissionInput) =>
    apiPatch<unknown>(`/submissions/${submissionId}/reject`, body),

  updateScore: (submissionId: number, body: UpdateScoreInput) =>
    apiPatch<unknown>(`/submissions/${submissionId}/score`, body),

  appeal: (submissionId: number, body: AppealCreateInput) =>
    apiPost<unknown>(`/submissions/${submissionId}/appeal`, body),

  reviewAppeal: (submissionId: number, body: AppealReviewInput) =>
    apiPost<AppealReviewView>(`/submissions/${submissionId}/appeal/review`, body),

  issueDownloadTicket: (submissionId: number) =>
    apiPost<DownloadTicket>(`/submissions/${submissionId}/download-ticket`),

  directGrant: (body: DirectGrantInput) =>
    apiPost<unknown>("/submissions/direct", body),

  batchGrant: (body: BatchGrantInput) =>
    apiPost<BatchGrantResult>("/submissions/batch", body),

  award: (body: AwardSubmissionInput) =>
    apiPost<unknown>("/submissions/award", body),

  batchConfirm: (body: BatchConfirmInput) =>
    apiPost<{ confirmed_count?: number }>("/submissions/batch-confirm", body),

  committeeDeliberate: (body: CommitteeDeliberateInput) =>
    apiPost<{ deliberated_count?: number }>("/submissions/committee-deliberate", body),

  importExcel: (file: File, extra: { item_id: number; year?: number }) => {
    const form = new FormData();
    form.append("file", file);
    form.append("item_id", String(extra.item_id));
    if (extra.year !== undefined) form.append("year", String(extra.year));
    return apiPost<{
      total_rows: number;
      success_count: number;
      error_count: number;
      errors?: Array<{ row: number; reason: string }>;
      [key: string]: unknown;
    }>("/submissions/excel", form);
  },
};

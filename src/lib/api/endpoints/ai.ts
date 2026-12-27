import { apiPost } from "../client";

export type AnalysisMeta = {
  analysis_source: string;
  fallback_used: boolean;
};

export type ClassifySubmissionResult = AnalysisMeta & {
  recommended_area_id: number | null;
  recommended_area_name: string | null;
  recommended_item_id: number | null;
  recommended_item_name: string | null;
  confidence: number;
  reason: string;
};

export type RecommendationActivity = {
  area_name: string;
  item_name: string;
  estimated_score: number;
  guide: string;
};

export type StudentRecommendationsResult = AnalysisMeta & {
  student_id: number;
  unmet_areas: string[];
  recommendations: RecommendationActivity[];
};

export type ChatReplyResult = AnalysisMeta & {
  conversation_id: string;
  reply: string;
};

export type TeacherChatReplyResult = ChatReplyResult & {
  at_risk_students: Array<{ student_id: number; name: string; hours: number }>;
};

export type ReviewDraftResult = AnalysisMeta & {
  submission_id: number;
  recommended_status: string;
  recommended_score: number;
  teacher_comment_draft: string;
  guideline_summary: string;
};

export type SummaryReportResult = AnalysisMeta & {
  status: "COMPLETED";
  year: number;
  grade: number | null;
  report_markdown: string;
};

export type AnomalyFlag = {
  type: string;
  submission_id: number | null;
  student_name: string;
  item_name: string | null;
  reason: string;
  reviewer_name: string | null;
  confidence: number;
};

export type AnomalyAuditResult = AnalysisMeta & {
  year: number;
  risk_score: number;
  anomaly_count: number;
  anomalies: AnomalyFlag[];
  audit_analysis: string;
};

export const aiApi = {
  classifySubmission: (body: { detail: string; description?: string }) =>
    apiPost<ClassifySubmissionResult>("/ai/classify-submission", body),

  studentRecommendations: (body: { student_id: number }) =>
    apiPost<StudentRecommendationsResult>("/ai/student/recommendations", body),

  studentChat: (body: { message: string; conversation_id?: string | null }) =>
    apiPost<ChatReplyResult>("/ai/student/chat", body),

  teacherReviewDraft: (body: { submission_id: number }) =>
    apiPost<ReviewDraftResult>("/ai/teacher/review-draft", body),

  teacherChat: (body: {
    message: string;
    grade: number;
    class_no: number;
    conversation_id?: string | null;
  }) => apiPost<TeacherChatReplyResult>("/ai/teacher/chat", body),

  adminSummaryReport: (body: { year: number; grade?: number | null }) =>
    apiPost<SummaryReportResult>("/ai/admin/summary-report", body),

  adminAuditAnomalies: (body: { year: number; threshold?: number; limit?: number }) =>
    apiPost<AnomalyAuditResult>("/ai/admin/audit-anomalies", body),
};

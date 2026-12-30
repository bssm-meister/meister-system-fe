import { API_BASE_URL, apiGet, apiPost } from "../client";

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

export type GeneratedCriteriaScoringType = 1 | 3 | 4;

export type GeneratedCriteriaItemDraft = {
  area_name: string;
  matched_area_id: number | null;
  name: string;
  target_grade: number;
  max_score: number;
  scoring_type: GeneratedCriteriaScoringType;
  requires_evidence: boolean;
  rule_config: Record<string, unknown>;
  group_name?: string | null;
  group_max_score?: number | null;
};

export type GeneratedCriteriaDraft = {
  year: number;
  model: string;
  extracted_pages: number;
  items: GeneratedCriteriaItemDraft[];
  warnings: string[];
};

export type GeneratedCriteriaItemApply = {
  area_id: number;
  name: string;
  target_grade: number;
  max_score: number;
  scoring_type: GeneratedCriteriaScoringType;
  requires_evidence: boolean;
  rule_config: Record<string, unknown>;
  group_name?: string | null;
  group_max_score?: number | null;
};

export type ApplyGeneratedCriteriaRequest = {
  year: number;
  items: GeneratedCriteriaItemApply[];
};

export type CreatedCriteriaItem = {
  item_id: number;
  area_id: number;
  name: string;
  target_grade?: number;
  max_score?: number;
  scoring_type?: number;
};

export type ApplyGeneratedCriteriaResult = {
  applied_count: number;
  created_items: CreatedCriteriaItem[];
};

export type GeneratedMeritRuleDraft = {
  code: string;
  type: "MERIT" | "DEMERIT";
  name: string;
  points: number;
  description?: string | null;
  related_area?: string | null;
};

export type GeneratedMeritRulesDraft = {
  year: number;
  model: string;
  extracted_pages: number;
  rules: GeneratedMeritRuleDraft[];
  warnings: string[];
};

export type ApplyGeneratedMeritRulesResult = {
  applied_count: number;
  skipped_count: number;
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

  generateCriteriaFromPdf: (formData: FormData) =>
    apiPost<GeneratedCriteriaDraft>("/ai/criteria/generate-from-pdf", formData),

  startCriteriaPdfJob: (formData: FormData) =>
    apiPost<PdfCriteriaJobStart>("/ai/criteria/generate-from-pdf/jobs", formData),

  getCriteriaPdfJob: (jobId: string) =>
    apiGet<PdfCriteriaJobStatus>(`/ai/criteria/jobs/${encodeURIComponent(jobId)}`),

  issueCriteriaPdfWsTicket: (jobId: string) =>
    apiPost<{ job_id: string; ws_ticket: string }>(
      `/ai/criteria/jobs/${encodeURIComponent(jobId)}/ws-ticket`,
    ),

  cancelCriteriaPdfJob: (jobId: string) =>
    apiPost<PdfCriteriaJobStatus>(
      `/ai/criteria/jobs/${encodeURIComponent(jobId)}/cancel`,
    ),

  criteriaPdfWsUrl: (jobId: string, ticket: string) => {
    const base = API_BASE_URL.startsWith("http")
      ? API_BASE_URL.replace(/^http/, "ws")
      : `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}${API_BASE_URL}`;
    return `${base}/ai/criteria/ws/${encodeURIComponent(jobId)}?ticket=${encodeURIComponent(ticket)}`;
  },

  applyGeneratedCriteria: (body: ApplyGeneratedCriteriaRequest) =>
    apiPost<ApplyGeneratedCriteriaResult>("/ai/criteria/apply", body),

  generateMeritRulesFromPdf: (formData: FormData) =>
    apiPost<GeneratedMeritRulesDraft>("/ai/merit-rules/from-pdf", formData),

  startMeritRulesPdfJob: (formData: FormData) =>
    apiPost<PdfCriteriaJobStart>("/ai/merit-rules/from-pdf/jobs", formData),

  getMeritRulesPdfJob: (jobId: string) =>
    apiGet<MeritRulesPdfJobStatus>(`/ai/criteria/jobs/${encodeURIComponent(jobId)}`),

  applyGeneratedMeritRules: (body: { year: number; rules: GeneratedMeritRuleDraft[] }) =>
    apiPost<ApplyGeneratedMeritRulesResult>("/ai/merit-rules/apply", body),
};

export type MeritRulesPdfJobStatus = Omit<PdfCriteriaJobStatus, "result"> & {
  result?: GeneratedMeritRulesDraft;
};

export type PdfCriteriaJobStart = {
  job_id: string;
  ws_ticket: string;
  status: string;
};

export type PdfCriteriaJobStatus = {
  job_id: string;
  stage: "QUEUED" | "EXTRACTING" | "MATCHING_AREAS" | "CALLING_AI" | "FINALIZING" | "COMPLETED" | "FAILED" | "CANCELLED";
  progress: number;
  message: string;
  result?: GeneratedCriteriaDraft;
  error?: string;
};

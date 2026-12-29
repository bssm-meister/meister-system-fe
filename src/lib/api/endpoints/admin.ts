import { apiDelete, apiDownloadBlob, apiGet, apiGetEnvelope, apiPatch, apiPost } from "../client";
import type {
  AuthRole,
  DelegatedPermission,
  DownloadTicket,
  PageQuery,
  TeacherPosition,
} from "../types";

export type AdminAccount = {
  uuid: string;
  id: string;
  name: string;
  email: string | null;
  role: AuthRole;
  is_deleted: boolean;
  must_change_password: boolean;
  grade: number | null;
  class_no: number | null;
  number: number | null;
  position?: TeacherPosition | null;
  delegated_permissions?: DelegatedPermission[];
  created_at: string;
};

export type IssuedCredential = {
  email: string;
  name: string;
  initial_password: string;
  role?: string;
  id?: string;
  student_uid?: string;
};

export type CreatedAccountResult = AdminAccount & {
  initial_password?: string | null;
};

export type BatchImportResult = {
  total_rows?: number;
  created_count?: number;
  failed_count?: number;
  academic_records_created?: number;
  issued_credentials?: IssuedCredential[];
  [key: string]: unknown;
};

export type CreateStudentInput = {
  name: string;
  student_uid: string;
  grade: number;
  class_no: number;
  number: number;
  target_year: number;
  email?: string;
  id?: string;
  admission_year?: number;
  initial_password?: string;
};

export type CreateTeacherInput = {
  name: string;
  email: string;
  id?: string;
  position?: TeacherPosition;
  grade?: number | null;
  class_no?: number | null;
  year?: number;
  initial_password?: string;
};

export type AdminUserPage = {
  total: number;
  items: AdminAccount[];
};

export type AdminUsersQuery = PageQuery & {
  role?: AuthRole;
  is_deleted?: boolean;
  include_deleted?: boolean;
  search?: string;
  grade?: number;
  class_no?: number;
};

/** BE-1: 교사 직책/담임반/위임 권한 변경 */
export type TeacherRoleUpdateInput = {
  year?: number | null;
  position: TeacherPosition;
  grade?: number | null;
  class_no?: number | null;
  delegated_permissions: DelegatedPermission[];
};

export type TeacherRoleView = {
  user_uuid: string;
  teacher_id: number;
  year: number;
  position: TeacherPosition;
  grade: number | null;
  class_no: number | null;
  delegated_permissions: DelegatedPermission[];
  updated_at: string;
};

export type InvitationCreateInput = {
  role: "student" | "teacher";
  count: number;
  expires_days?: number;
  memo?: string | null;
};

export type IssuedInvitation = {
  code: string;
  role: AuthRole;
  expires_at: string;
};

export type InvitationInfo = IssuedInvitation & {
  role_code: number;
  max_uses: number;
  used_count: number;
  is_expired: boolean;
  created_at: string;
};

export type Graduate = {
  student_id: number;
  name: string;
  graduated_at: string | null;
  retention_until: string;
  final_score: number | null;
  cert_status: string | null;
  is_retention_expired: boolean;
};

export type AdminResetPasswordInput = {
  notify_email?: boolean;
  include_temp_password_in_email?: boolean;
};

export type AdminResetPasswordResult = {
  user_uuid: string;
  login_id: string;
  temp_password: string;
  must_change_password: boolean;
  email_notified: boolean;
};

/** BE-5: NEIS 학생 동기화 드라이런/차이 미리보기 */
export type NeisDiffStatus = "NEW" | "CHANGED" | "MISMATCH" | "UNCHANGED";

export type NeisPreviewItem = {
  student_uid: string;
  id: string;
  name: string;
  grade: number;
  class_no: number;
  number: number;
  status: NeisDiffStatus;
  current_grade?: number | null;
  current_class_no?: number | null;
  current_number?: number | null;
  current_name?: string | null;
  reason?: string | null;
};

export type NeisPreviewSummary = {
  total: number;
  new_count: number;
  changed_count: number;
  mismatch_count: number;
  unchanged_count: number;
};

export type NeisPreview = {
  year: number;
  grade: number;
  class_no?: number | null;
  roster_source: "UPLOAD" | "INBOX" | "DB_ONLY";
  summary: NeisPreviewSummary;
  items: NeisPreviewItem[];
};

export type NeisSyncInput = {
  year: number;
  grade: number;
  class_no?: number | null;
  roster_base64?: string | null;
  dry_run?: boolean;
};

export type NeisSyncedResult = {
  synced_count: number;
  updated_students: number;
  new_students: number;
  dry_run?: boolean;
  summary?: NeisPreviewSummary | null;
  items?: NeisPreviewItem[] | null;
};

export type SchoolInfo = {
  school_code: string;
  school_name: string;
  office_code: string;
  office_name: string;
  established_date: string;
  api_status: string;
};

export type SchoolClass = {
  year: number;
  grade: number;
  class_no: number;
  class_name: string;
  homeroom_teacher: string | null;
  student_count: number;
};

export type AdminOverview = {
  year: number;
  total_students: number;
  certifiable_count: number;
  reviewing_count: number;
  unmet_count: number;
  area_stats: Array<{ area_name: string; pass_rate: number }>;
};

export type RecalculateInput = {
  year: number;
  grade?: number | null;
  fix_anomalies?: boolean;
};

export type RecalculatedResult = {
  recalculated_count: number;
  fixed_anomalies_count: number;
  elapsed_time_ms: number;
};

export type StorageGcInput = {
  max_age_seconds?: number;
  grace_period_hours?: number | null;
  dry_run?: boolean;
};

export type SystemPurgeInput = {
  retention_days?: number;
  target?: "all" | "soft_deleted" | "expired_students";
  dry_run?: boolean;
};

export type GraduatePurgeInput = {
  dry_run?: boolean;
  cutoff_date?: string | null;
};

export type AuditLogQuery = PageQuery & {
  action_type?: string;
  actor_role?: AuthRole | string;
  keyword?: string;
  start_date?: string;
  end_date?: string;
  sort_by?: "created_at" | "log_id" | "action_type";
  sort_direction?: "asc" | "desc";
  masked?: boolean;
};

export type PromotionPrepareInput = {
  source_year: number;
  target_year: number;
};

export type PromotionRosterRequest = {
  target_year: number;
  roster_token: string;
};

export type PromotionStudentReviewInput = {
  roster_token: string;
  enrollment_status: "ENROLLED" | "LEAVE" | "DROPOUT" | "TRANSFERRED_OUT" | "GRADUATED";
  reason?: string | null;
};

export type PromotionTeacherAssignment = {
  teacher_id: number;
  grade?: number | null;
  class_num?: number | null;
  position: TeacherPosition;
  delegated_permissions?: DelegatedPermission[];
};

export type PromotionTeacherReassignInput = {
  target_year: number;
  mappings: PromotionTeacherAssignment[];
};

export type PromotionPreviewStudent = {
  student_id: number | null;
  name: string;
  current_grade: number | null;
  current_class: number | null;
  new_grade: number | null;
  new_class: number | null;
  new_number: number | null;
  status: string;
  needs_review: boolean;
  retention_until?: string | null;
};

export type PromotionPreview = {
  total_students: number;
  normal_promoted_count: number;
  graduates_count: number;
  transferred_in_count: number;
  transferred_out_count: number;
  repeaters_count: number;
  unmatched_count: number;
  promotions: PromotionPreviewStudent[];
};

export const adminApi = {
  // 대시보드 · 재산정 · 내보내기
  overview: (query?: { year?: number; grade?: number }) =>
    apiGet<AdminOverview>("/admin/overview", query),
  recalculate: (body: RecalculateInput) =>
    apiPost<RecalculatedResult>("/admin/recalculate", body),
  exportStats: (query: { year: number; grade?: number; format?: "xlsx" | "pdf" | "csv" }) =>
    apiGet<DownloadTicket>("/admin/export/stats", query),

  // 감사 로그 · 정리
  auditLogs: (query?: AuditLogQuery) =>
    apiGetEnvelope<unknown[]>("/admin/audit-logs", query),
  storageGc: (body: StorageGcInput) =>
    apiPost<Record<string, unknown>>("/admin/storage/gc", body),
  systemPurge: (body: SystemPurgeInput) =>
    apiPost<Record<string, unknown>>("/admin/system/purge", body),
  graduates: (query?: PageQuery) =>
    apiGetEnvelope<Graduate[]>("/admin/graduates", query),
  graduatesPurge: (body: GraduatePurgeInput) =>
    apiPost<Record<string, unknown>>("/admin/graduates/purge", body),

  // 사용자 · 초대코드 · BE-1 권한 변경
  listUsers: (query?: AdminUsersQuery) =>
    apiGetEnvelope<AdminUserPage>("/admin/users", query),
  createStudent: (body: CreateStudentInput) =>
    apiPost<CreatedAccountResult>("/admin/users/students", body),
  createTeacher: (body: CreateTeacherInput) =>
    apiPost<CreatedAccountResult>("/admin/users/teachers", body),
  updateTeacherRole: (userUuid: string, body: TeacherRoleUpdateInput) =>
    apiPatch<TeacherRoleView>(`/admin/users/${userUuid}/teacher-role`, body),
  resetPassword: (userUuid: string, body?: AdminResetPasswordInput) =>
    apiPost<AdminResetPasswordResult>(`/admin/users/${userUuid}/reset-password`, body ?? {}),
  softDeleteUser: (userUuid: string, reason: string) =>
    apiPatch<unknown>(`/admin/users/${userUuid}/soft-delete`, { reason }),
  restoreUser: (userUuid: string) =>
    apiPatch<unknown>(`/admin/users/${userUuid}/restore`),
  batchImportStudents: (file: File, targetYear: number) => {
    const form = new FormData();
    form.append("file", file);
    form.append("target_year", String(targetYear));
    return apiPost<BatchImportResult>("/admin/users/batch/students", form);
  },
  batchImportTeachers: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiPost<BatchImportResult>("/admin/users/batch/teachers", form);
  },
  listInvitations: (query?: PageQuery) =>
    apiGetEnvelope<InvitationInfo[]>("/admin/users/invitations", query),
  createInvitation: (body: InvitationCreateInput) =>
    apiPost<IssuedInvitation[]>("/admin/users/invitations", body),
  revokeInvitation: (code: string) =>
    apiDelete<unknown>(`/admin/users/invitations/${encodeURIComponent(code)}`),

  // NEIS · BE-5 드라이런 미리보기
  neisSchoolInfo: () => apiGet<SchoolInfo>("/admin/neis/school-info"),
  neisClasses: (query?: { year?: number; grade?: number }) =>
    apiGet<SchoolClass[]>("/admin/neis/classes", query),
  neisClassPreview: (grade: number, classNo: number, query?: { year?: number }) =>
    apiGet<NeisPreview>(`/admin/neis/classes/${grade}/${classNo}/preview`, query),
  neisSyncStudents: (body: NeisSyncInput) =>
    apiPost<NeisSyncedResult>("/admin/neis/sync-students", body),
  neisExportRecord: (query: {
    year: number;
    grade?: number;
  }) => apiGet<DownloadTicket>("/admin/neis/export-record", query),

  // 진급 · 졸업
  preparePromotion: (body: PromotionPrepareInput) =>
    apiPost<{ target_year: number; status: "GRACE_PERIOD"; copied_items_count: number }>(
      "/admin/promotions/prepare",
      body,
    ),
  downloadPromotionRosterTemplate: () =>
    apiDownloadBlob("/admin/promotions/roster-template"),
  uploadPromotionAssignments: (file: File, targetYear: number) => {
    const form = new FormData();
    form.append("file", file);
    form.append("target_year", String(targetYear));
    return apiPost<{ roster_token: string; parsed_students_count: number }>(
      "/admin/promotions/assignments/upload",
      form,
    );
  },
  previewPromotion: (body: PromotionRosterRequest) =>
    apiPost<PromotionPreview>("/admin/promotions/preview", body),
  reviewPromotionStudent: (studentId: number, body: PromotionStudentReviewInput) =>
    apiPatch<unknown>(`/admin/promotions/students/${studentId}/status`, body),
  reassignPromotionTeachers: (body: PromotionTeacherReassignInput) =>
    apiPost<{ target_year: number; reassigned_count: number }>(
      "/admin/promotions/teachers/reassign",
      body,
    ),
  confirmPromotion: (body: PromotionRosterRequest) =>
    apiPost<{
      target_year: number;
      promoted_count: number;
      graduated_count: number;
      academic_records_created: number;
      executed_at: string;
    }>("/admin/promotions/confirm", body),
};

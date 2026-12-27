/**
 * Meister V2 API 공통 타입 정의.
 */

export type AuthRole = "student" | "teacher" | "admin";

export type TeacherPosition = "정담임" | "부담임" | "일반교사";

export type DelegatedPermission =
  | "EXCEL_UPLOAD"
  | "BATCH_CONFIRM"
  | "COMMITTEE_DELIBERATE"
  | "DEMERIT_ALERT_RECEIVER";

export type YearStatus = "ACTIVE" | "GRACE_PERIOD" | "CLOSED";

export type ThresholdMode = "PERCENT" | "RAW_SCORE";

export type ErrorDetail = {
  code: string;
  message: string;
};

export type PageMetadata = {
  page: number;
  size: number;
  total_elements: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
  server_time?: string;
};

export type SrFormat<T> = {
  status: number;
  code: string;
  message: string;
  data: T;
  metadata?: PageMetadata | Record<string, unknown> | null;
  status_code?: number;
  success?: boolean;
  error?: ErrorDetail | null;
};

export type EnvelopeResult<T> = {
  data: T;
  message: string;
  metadata?: PageMetadata | Record<string, unknown> | null;
  status: number;
  code: string;
};

export type UserProfile = {
  uuid: string;
  id: string;
  name: string;
  email: string;
  role: AuthRole;
  role_code: 0 | 1 | 2;
  must_change_password: boolean;
  // 학생 전용
  student_id?: number | null;
  student_uid?: string | null;
  number?: number | null;
  // 교사/관리자 전용
  teacher_id?: number | null;
  position?: TeacherPosition | null;
  delegated_permissions?: DelegatedPermission[] | null;
  // 공통(학생/담임)
  grade?: number | null;
  class_no?: number | null;
};

export type RefreshTokens = {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
};

export type AuthTokens = RefreshTokens & {
  user: UserProfile;
};

export type CodebookMeritRule = {
  code: string;
  name: string;
  type: "MERIT" | "DEMERIT";
  points: number;
};

export type Codebook = {
  years: number[];
  positions: TeacherPosition[];
  delegated_permissions: DelegatedPermission[];
  merit_rules: CodebookMeritRule[];
};

export type YearView = {
  year: number;
  status: YearStatus;
  is_activated: boolean;
  created_at: string | null;
};

export type NotificationCategory =
  | "DEMERIT_ALERT"
  | "SUBMISSION_REVIEW"
  | "APPEAL"
  | "VOLUNTEER"
  | "PROMOTION"
  | "SYSTEM";

export type NotificationItem = {
  notification_id: number;
  category: NotificationCategory;
  title: string;
  message: string;
  target_type: string | null;
  target_id: string | null;
  is_read: boolean;
  created_at: string;
  read_at: string | null;
};

export type NotificationPage = {
  total: number;
  items: NotificationItem[];
};

export type NotificationsRead = {
  updated_count: number;
};

export type UnreadCountResponse = {
  unread_count: number;
};

export type DownloadTicket = {
  ticket?: string;
  download_ticket?: string;
  download_url?: string;
  downloadUrl?: string;
  file_name?: string;
  expires_in?: number;
  expiresIn?: number;
};

export type SseTicket = {
  ticket: string;
  expires_in: number;
};

export type UploadFileResponse = {
  file_path: string;
  original_filename: string;
  file_size: number;
  content_type: string;
};

export type BatchTaskType =
  | "EXCEL_UPLOAD"
  | "NEIS_SYNC"
  | "SCORE_RECALCULATE"
  | "ANNUAL_PROMOTION"
  | "STORAGE_GC";

export type BatchTaskStatus = "QUEUED" | "PROCESSING" | "COMPLETED" | "FAILED";

export type CreatedTask = {
  task_id: string;
  task_type: string;
  status: "QUEUED";
  created_at: string;
};

export type TaskInfo = {
  task_id: string;
  task_type: string;
  status: BatchTaskStatus;
  progress_pct: number;
  total_items: number;
  processed_items: number;
  error_count: number;
  started_at: string | null;
};

export type PageQuery = {
  page?: number;
  size?: number;
};

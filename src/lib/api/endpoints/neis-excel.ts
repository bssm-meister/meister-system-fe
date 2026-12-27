import { apiGet, apiPost } from "../client";

export type AttendanceScoreMode = "NONE" | "PERFECT_OR_DEDUCT";

export type AttendancePreviewItem = {
  row_number: number;
  student_id: number;
  student_uid: string;
  grade: number;
  class_no: number;
  number: number;
  name: string;
  school_days: number;
  absence_illness: number;
  absence_unexcused: number;
  absence_other: number;
  tardy_illness: number;
  tardy_unexcused: number;
  tardy_other: number;
  early_leave_illness: number;
  early_leave_unexcused: number;
  early_leave_other: number;
  result_illness: number;
  result_unexcused: number;
  result_other: number;
  remarks?: string | null;
};

export type AttendanceUnmatchedItem = {
  row_number: number;
  grade: number;
  class_no: number;
  number: number;
  name: string;
  reason: string;
};

export type AttendancePreview = {
  preview_token: string;
  year: number;
  semester: 1 | 2;
  grade: number;
  class_no: number;
  total_students: number;
  matched_count: number;
  unmatched_count: number;
  items: AttendancePreviewItem[];
  unmatched: AttendanceUnmatchedItem[];
};

export type AttendanceConfirmInput = {
  preview_token: string;
  item_id?: number | null;
  score_mode?: AttendanceScoreMode;
  perfect_score?: number | null;
  unexcused_absence_penalty?: number;
  unexcused_late_penalty?: number;
};

export type AttendanceGrantError = {
  student_id: number;
  reason: string;
};

export type AttendanceConfirmResult = {
  year: number;
  semester: 1 | 2;
  saved_count: number;
  granted_count: number;
  grant_failed_count: number;
  grant_errors: AttendanceGrantError[];
};

export type AttendanceRecordView = {
  attendance_id: number;
  student_id: number;
  student_uid: string;
  student_name: string;
  year: number;
  semester: number;
  grade: number;
  class_no: number;
  number: number;
  school_days: number;
  absence_illness: number;
  absence_unexcused: number;
  absence_other: number;
  tardy_illness: number;
  tardy_unexcused: number;
  tardy_other: number;
  early_leave_illness: number;
  early_leave_unexcused: number;
  early_leave_other: number;
  result_illness: number;
  result_unexcused: number;
  result_other: number;
  remarks?: string | null;
  updated_at?: string | null;
};

export type AttendanceListQuery = {
  year?: number;
  semester?: 1 | 2;
  grade?: number;
  class_no?: number;
  student_id?: number;
};

export type GradeMetric =
  | "RAW_AVG"
  | "RAW_WEIGHTED_AVG"
  | "SUBJECT_RAW"
  | "ACHIEVEMENT"
  | "RANK_GRADE";

export type GradeAggregation = "AVG" | "SUM";
export type AchievementKey = "A" | "B" | "C" | "D" | "E";

export type GradeSubjectInfo = {
  name: string;
  credits: number;
  has_rank_grade: boolean;
};

export type GradeSubjectScore = {
  name: string;
  raw_score?: number | null;
  achievement?: string | null;
  rank_grade?: number | null;
  rank?: number | null;
  enrolled_count?: number | null;
};

export type GradePreviewItem = {
  student_id: number;
  student_uid: string;
  grade: number;
  class_no: number;
  number: number;
  name: string;
  has_scores: boolean;
  scores: GradeSubjectScore[];
};

export type GradeUnmatchedItem = {
  grade: number;
  class_no: number;
  number: number;
  name: string;
  reason: string;
};

export type GradePreview = {
  preview_token: string;
  year: number;
  detected_year?: number | null;
  detected_semester?: number | null;
  grade: number;
  class_no: number;
  subjects: GradeSubjectInfo[];
  total_students: number;
  scored_students: number;
  empty_students: number;
  matched_count: number;
  unmatched_count: number;
  items: GradePreviewItem[];
  unmatched: GradeUnmatchedItem[];
};

export type GradeImportConfirmInput = {
  preview_token: string;
  item_id: number;
  metric: GradeMetric;
  selected_subjects: string[];
  scale_to_max?: boolean;
  achievement_scores?: Partial<Record<AchievementKey, number>> | null;
  achievement_aggregation?: GradeAggregation;
  rank_grade_scores?: Record<string, number> | null;
  rank_grade_aggregation?: GradeAggregation;
};

export type GradeImportError = {
  student_id: number;
  student_name?: string | null;
  reason: string;
};

export type GradeImportResult = {
  batch_id: number;
  year: number;
  item_id: number;
  metric: string;
  total_rows: number;
  success_count: number;
  skipped_count: number;
  failed_count: number;
  errors: GradeImportError[];
};

export const neisExcelApi = {
  previewAttendance: (file: File, semester: 1 | 2, year?: number) => {
    const form = new FormData();
    form.append("file", file);
    form.append("semester", String(semester));
    if (year !== undefined) form.append("year", String(year));
    return apiPost<AttendancePreview>("/attendance/neis/preview", form);
  },

  confirmAttendance: (payload: AttendanceConfirmInput) =>
    apiPost<AttendanceConfirmResult>("/attendance/neis/confirm", payload),

  listAttendance: (query?: AttendanceListQuery) =>
    apiGet<AttendanceRecordView[]>("/attendance", query),

  previewGrades: (file: File, year?: number) => {
    const form = new FormData();
    form.append("file", file);
    if (year !== undefined) form.append("year", String(year));
    return apiPost<GradePreview>("/submissions/neis-grade/preview", form);
  },

  confirmGrades: (payload: GradeImportConfirmInput) =>
    apiPost<GradeImportResult>("/submissions/neis-grade/confirm", payload),
};

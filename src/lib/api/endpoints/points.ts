import { apiDelete, apiGet, apiGetEnvelope, apiPatch, apiPost, apiPut } from "../client";
import type { PageQuery } from "../types";

export type PointType = "MERIT" | "DEMERIT";

export type RuleCreateInput = {
  code: string;
  name: string;
  type: PointType;
  points: number;
  description?: string | null;
  related_area?: string | null;
  is_active?: boolean;
};

export type RuleUpdateInput = {
  name?: string;
  type?: PointType;
  points?: number;
  description?: string | null;
  related_area?: string | null;
  is_active?: boolean;
};

export type RuleView = RuleCreateInput & {
  id: number;
  year: number;
};

export type PointCreateInput = {
  student_id: number;
  rule_code: string;
  reason: string;
  occurred_at: string;
  related_area?: string | null;
  points?: number;
};

/** BE-4a: 상벌점 다중 학생 일괄 부여 */
export type PointBatchCreateInput = {
  student_ids: number[];
  rule_code: string;
  reason: string;
  occurred_at: string;
  related_area?: string | null;
  points?: number;
};

export type PointUpdateInput = {
  version: number;
  points?: number;
  reason?: string;
  occurred_at?: string;
};

export type PointView = {
  version: number;
  point_id: number;
  merits_point_id?: number;
  student_id: number;
  rule_name: string | null;
  type: PointType;
  points: number;
  occurred_at: string;
  assigned_by_name: string | null;
  reason: string;
  current_net_demerit: number;
  threshold_alert_triggered: boolean;
  alert_level: number | null;
};

export type PointBatchView = {
  total_count: number;
  success_count: number;
  items: PointView[];
};

export type PointPage = {
  total: number;
  items: PointView[];
};

export type PointDeleted = {
  point_id: number;
  deleted: boolean;
};

export type ThresholdStudent = {
  student_id: number;
  name: string;
  student_number: number;
  grade: number;
  class_no: number;
  net_demerit: number;
  threshold_level: number;
  last_demerit_date: string | null;
  homeroom_notified: boolean;
};

export type PointsQuery = PageQuery & {
  year?: number;
  student_id?: number;
  grade?: number;
  class_no?: number;
  type?: PointType;
  from_date?: string;
  to_date?: string;
};

export const pointsApi = {
  listRules: (query?: { year?: number; type?: PointType; is_active?: boolean; include_inactive?: boolean }) =>
    apiGet<RuleView[]>("/merit/rules", query),

  createRule: (body: RuleCreateInput) =>
    apiPost<RuleView>("/merit/rules", body),

  updateRule: (ruleId: number, body: RuleUpdateInput) =>
    apiPut<RuleView>(`/merit/rules/${ruleId}`, body),

  deleteRule: (ruleId: number) =>
    apiDelete<RuleView>(`/merit/rules/${ruleId}`),

  deleteRulesBatch: (ruleIds: number[]) =>
    apiPost<{ deleted_count: number }>("/merit/rules/batch-delete", { rule_ids: ruleIds }),

  list: (query?: PointsQuery) =>
    apiGetEnvelope<PointPage>("/points", query),

  create: (body: PointCreateInput) =>
    apiPost<PointView>("/points", body),

  createBatch: (body: PointBatchCreateInput) =>
    apiPost<PointBatchView>("/points/batch", body),

  update: (pointId: number, body: PointUpdateInput) =>
    apiPatch<PointView>(`/points/${pointId}`, body),

  remove: (pointId: number) =>
    apiDelete<PointDeleted>(`/points/${pointId}`),

  thresholdAlerts: (query?: PageQuery & { level?: 10 | 20; year?: number; grade?: number; class_no?: number }) =>
    apiGet<ThresholdStudent[]>("/points/notifications/threshold", query),
};

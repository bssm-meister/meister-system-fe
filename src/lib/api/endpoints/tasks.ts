import { apiGet, apiPost, subscribeSseWithTicket, type SseHandlers } from "../client";
import type { CreatedTask, TaskInfo } from "../types";
import type { NeisSyncInput, RecalculateInput, StorageGcInput } from "./admin";
import type { VolunteerImportConfirmInput } from "./volunteer";
import { notificationsApi } from "./auth";

export type BatchTaskRequest =
  | { task_type: "EXCEL_UPLOAD"; payload: { file_base64: string; target_year?: number } | VolunteerImportConfirmInput }
  | { task_type: "NEIS_SYNC"; payload: NeisSyncInput }
  | { task_type: "SCORE_RECALCULATE"; payload: RecalculateInput }
  | { task_type: "ANNUAL_PROMOTION"; payload: { target_year: number; roster_token: string } }
  | { task_type: "STORAGE_GC"; payload: StorageGcInput & { dry_run?: boolean } };

export const tasksApi = {
  create: (body: BatchTaskRequest) => apiPost<CreatedTask>("/batch/tasks", body),

  status: (taskId: string) => apiGet<TaskInfo>(`/batch/tasks/${encodeURIComponent(taskId)}`),

  subscribeProgress: (
    taskId: string,
    handlers: Omit<SseHandlers, "streamPath"> = {},
  ) =>
    subscribeSseWithTicket(notificationsApi.issueStreamTicket, {
      ...handlers,
      streamPath: `/batch/tasks/${encodeURIComponent(taskId)}/progress`,
    }),
};

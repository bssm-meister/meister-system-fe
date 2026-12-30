export {
  API_BASE_URL,
  ApiError,
  apiDelete,
  apiGet,
  apiGetEnvelope,
  apiPatch,
  apiPost,
  apiPut,
  apiRequest,
  buildApiUrl,
  configureAuthClient,
  downloadWithTicket,
  fetchWithTicket,
  isOptimisticLockConflict,
  isTransientError,
  refreshAccessTokenSingleFlight,
  subscribeSseWithTicket,
  type QueryParams,
  type QueryPrimitive,
  type QueryValue,
  type RequestOptions,
  type SseHandlers,
} from "./client";

export {
  normalizeMinus,
  parseNormalizedNumber,
  todayKstIso,
} from "./normalize";

export { fetchAllPages, type PagedItems } from "./paging";

export {
  AuthProvider,
  roleHomePath,
  useAuth,
  type AuthContextValue,
} from "./auth-store";

export {
  AcademicYearProvider,
  useAcademicYear,
  type AcademicYearContextValue,
} from "./academic-year-context";

export type * from "./types";

export { authApi, notificationsApi } from "./endpoints/auth";
export { criteriaApi } from "./endpoints/criteria";
export { submissionsApi } from "./endpoints/submissions";
export { studentApi } from "./endpoints/student";
export { teacherApi } from "./endpoints/teacher";
export { pointsApi } from "./endpoints/points";
export {
  type CohortScoringPolicy,
  defaultCohortScoringPolicy,
  volunteerApi,
} from "./endpoints/volunteer";
export { adminApi } from "./endpoints/admin";
export { aiApi } from "./endpoints/ai";
export { tasksApi } from "./endpoints/tasks";
export { neisExcelApi } from "./endpoints/neis-excel";

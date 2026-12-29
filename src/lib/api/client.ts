/**
 * Meister V2 HTTP 클라이언트.
 * - SrFormat<T> 봉투 언래핑 및 ApiError 정규화
 * - Bearer Access Token 자동 첨부 + 401 Single-Flight Refresh Token Rotation
 * - Ticket 기반 파일 다운로드 및 SSE 구독 헬퍼
 * - 낙관적 락(409) 판별/버전 주입 헬퍼
 */

import type { DownloadTicket, EnvelopeResult, RefreshTokens, SrFormat, SseTicket } from "./types";

export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api/v2").replace(/\/+$/, "");

export class ApiError extends Error {
  readonly status: number;
  readonly errorCode: string;
  readonly details: unknown;
  readonly requestId: string | null;

  constructor(params: {
    status: number;
    errorCode?: string;
    message: string;
    details?: unknown;
    requestId?: string | null;
  }) {
    super(params.message);
    this.name = "ApiError";
    this.status = params.status;
    this.errorCode = params.errorCode ?? "UNKNOWN_ERROR";
    this.details = params.details;
    this.requestId = params.requestId ?? null;
  }
}

export type QueryPrimitive = string | number | boolean;
export type QueryValue = QueryPrimitive | QueryPrimitive[] | null | undefined;
export type QueryParams = Record<string, QueryValue>;

export type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: QueryParams;
  body?: unknown;
  headers?: HeadersInit;
  signal?: AbortSignal;
  /** Authorization 헤더 첨부 및 401 자동 리프레시를 생략한다. */
  skipAuth?: boolean;
};

type AuthClientHooks = {
  getAccessToken: () => string | null;
  getRefreshToken: () => string | null;
  onTokensRefreshed: (tokens: RefreshTokens) => void;
  onSessionExpired: () => void;
};

let authHooks: AuthClientHooks = {
  getAccessToken: () => null,
  getRefreshToken: () => null,
  onTokensRefreshed: () => undefined,
  onSessionExpired: () => undefined,
};

let inflightRefresh: Promise<string | null> | null = null;

export function configureAuthClient(hooks: AuthClientHooks) {
  authHooks = hooks;
}

const NO_REFRESH_PATHS = new Set([
  "/auth/login",
  "/auth/refresh",
  "/auth/logout",
  "/auth/register",
  "/auth/send-otp",
  "/auth/verify-otp",
  "/auth/forgot-password",
]);

function normalizePath(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return path.startsWith("/") ? path : `/${path}`;
}

export function buildApiUrl(path: string, query?: QueryParams): string {
  const normalized = normalizePath(path);
  const base = /^https?:\/\//i.test(normalized)
    ? normalized
    : normalized.startsWith(`${API_BASE_URL}/`) || normalized === API_BASE_URL
      ? normalized
      : `${API_BASE_URL}${normalized}`;

  if (!query) return base;

  const params = new URLSearchParams();
  for (const [key, rawValue] of Object.entries(query)) {
    if (rawValue === null || rawValue === undefined) continue;
    if (Array.isArray(rawValue)) {
      for (const item of rawValue) {
        params.append(key, String(item));
      }
    } else {
      params.append(key, String(rawValue));
    }
  }
  const qs = params.toString();
  if (!qs) return base;
  return base.includes("?") ? `${base}&${qs}` : `${base}?${qs}`;
}

function isFormData(value: unknown): value is FormData {
  return typeof FormData !== "undefined" && value instanceof FormData;
}

function extractRequestId(headers: Headers): string | null {
  return headers.get("x-request-id") ?? headers.get("x-correlation-id") ?? null;
}

async function parseErrorResponse(res: Response): Promise<ApiError> {
  const requestId = extractRequestId(res.headers);
  const contentType = res.headers.get("content-type") ?? "";
  let payload: unknown = null;

  try {
    if (contentType.includes("application/json")) {
      payload = await res.json();
    } else {
      const text = await res.text();
      payload = text || null;
    }
  } catch {
    payload = null;
  }

  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    const legacyErr =
      obj.error && typeof obj.error === "object"
        ? (obj.error as Record<string, unknown>)
        : null;
    const errorCode =
      (typeof obj.code === "string" && obj.code) ||
      (typeof legacyErr?.code === "string" && legacyErr.code) ||
      `HTTP_${res.status}`;
    const detailText =
      typeof obj.detail === "string"
        ? obj.detail
        : Array.isArray(obj.detail)
          ? obj.detail
              .map((entry) =>
                entry && typeof entry === "object" && "msg" in entry
                  ? String((entry as { msg: unknown }).msg)
                  : String(entry),
              )
              .join(", ")
          : undefined;
    const message =
      (typeof obj.message === "string" && obj.message) ||
      (typeof legacyErr?.message === "string" && legacyErr.message) ||
      detailText ||
      res.statusText ||
      "요청 처리 중 오류가 발생했습니다.";

    return new ApiError({
      status: res.status,
      errorCode,
      message,
      details: obj.data ?? obj.detail ?? legacyErr ?? undefined,
      requestId,
    });
  }

  return new ApiError({
    status: res.status,
    errorCode: `HTTP_${res.status}`,
    message:
      typeof payload === "string" && payload.trim()
        ? payload.trim()
        : res.statusText || "요청 처리 중 오류가 발생했습니다.",
    requestId,
  });
}

/**
 * Single-flight Refresh Token Rotation.
 * 동시 다발적인 401 응답이 와도 `/auth/refresh` 호출은 1번만 수행한다.
 */
export async function refreshAccessTokenSingleFlight(): Promise<string | null> {
  if (inflightRefresh) return inflightRefresh;

  const refreshToken = authHooks.getRefreshToken();
  if (!refreshToken) {
    authHooks.onSessionExpired();
    return null;
  }

  inflightRefresh = (async () => {
    try {
      const res = await fetch(buildApiUrl("/auth/refresh"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });

      if (!res.ok) {
        authHooks.onSessionExpired();
        return null;
      }

      const json = (await res.json()) as SrFormat<RefreshTokens>;
      if (!json?.data?.access_token || !json?.data?.refresh_token) {
        authHooks.onSessionExpired();
        return null;
      }

      authHooks.onTokensRefreshed(json.data);
      return json.data.access_token;
    } catch {
      authHooks.onSessionExpired();
      return null;
    } finally {
      inflightRefresh = null;
    }
  })();

  return inflightRefresh;
}

async function executeFetch(
  url: string,
  options: RequestOptions,
  accessToken: string | null,
): Promise<Response> {
  const headers = new Headers(options.headers);
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }
  if (!options.skipAuth && accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  let body: BodyInit | undefined;
  if (options.body === undefined || options.body === null) {
    body = undefined;
  } else if (isFormData(options.body)) {
    // FormData는 브라우저가 boundary를 포함해 Content-Type을 자동 설정한다.
    headers.delete("Content-Type");
    body = options.body;
  } else if (typeof options.body === "string" || options.body instanceof Blob) {
    body = options.body;
  } else {
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    body = JSON.stringify(options.body);
  }

  return fetch(url, {
    method: options.method ?? "GET",
    headers,
    body,
    signal: options.signal,
  });
}

function shouldAttemptRefresh(path: string, status: number, skipAuth?: boolean): boolean {
  if (skipAuth || status !== 401) return false;
  const normalized = normalizePath(path).split("?")[0];
  return !NO_REFRESH_PATHS.has(normalized);
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<EnvelopeResult<T>> {
  const url = buildApiUrl(path, options.query);
  const initialToken = options.skipAuth ? null : authHooks.getAccessToken();

  let res = await executeFetch(url, options, initialToken);

  if (shouldAttemptRefresh(path, res.status, options.skipAuth)) {
    const refreshedToken = await refreshAccessTokenSingleFlight();
    if (refreshedToken) {
      res = await executeFetch(url, options, refreshedToken);
    } else {
      throw await parseErrorResponse(res);
    }
  }

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  if (res.status === 204) {
    return {
      data: undefined as T,
      message: "",
      metadata: null,
      status: 204,
      code: "SUCCESS",
    };
  }

  const envelope = (await res.json()) as SrFormat<T>;
  return {
    data: envelope.data,
    message: envelope.message ?? "",
    metadata: envelope.metadata ?? null,
    status: envelope.status ?? res.status,
    code: envelope.code ?? "SUCCESS",
  };
}

export async function apiDownloadBlob(
  path: string,
  options: Omit<RequestOptions, "method" | "body"> = {},
): Promise<Blob> {
  const url = buildApiUrl(path, options.query);
  const initialToken = options.skipAuth ? null : authHooks.getAccessToken();
  let res = await executeFetch(url, { ...options, method: "GET" }, initialToken);

  if (shouldAttemptRefresh(path, res.status, options.skipAuth)) {
    const refreshedToken = await refreshAccessTokenSingleFlight();
    if (refreshedToken) {
      res = await executeFetch(url, { ...options, method: "GET" }, refreshedToken);
    } else {
      throw await parseErrorResponse(res);
    }
  }

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
  return res.blob();
}

export async function apiGet<T>(
  path: string,
  query?: QueryParams,
  options?: Omit<RequestOptions, "method" | "query">,
): Promise<T> {
  const envelope = await apiRequest<T>(path, { ...options, method: "GET", query });
  return envelope.data;
}

export async function apiGetEnvelope<T>(
  path: string,
  query?: QueryParams,
  options?: Omit<RequestOptions, "method" | "query">,
): Promise<EnvelopeResult<T>> {
  return apiRequest<T>(path, { ...options, method: "GET", query });
}

export async function apiPost<T>(
  path: string,
  body?: unknown,
  options?: Omit<RequestOptions, "method" | "body">,
): Promise<T> {
  const envelope = await apiRequest<T>(path, { ...options, method: "POST", body });
  return envelope.data;
}

export async function apiPut<T>(
  path: string,
  body?: unknown,
  options?: Omit<RequestOptions, "method" | "body">,
): Promise<T> {
  const envelope = await apiRequest<T>(path, { ...options, method: "PUT", body });
  return envelope.data;
}

export async function apiPatch<T>(
  path: string,
  body?: unknown,
  options?: Omit<RequestOptions, "method" | "body">,
): Promise<T> {
  const envelope = await apiRequest<T>(path, { ...options, method: "PATCH", body });
  return envelope.data;
}

export async function apiDelete<T>(
  path: string,
  options?: Omit<RequestOptions, "method">,
): Promise<T> {
  const envelope = await apiRequest<T>(path, { ...options, method: "DELETE" });
  return envelope.data;
}

function resolveDownloadUrl(rawUrl: string): string {
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;
  if (rawUrl.startsWith(`${API_BASE_URL}/`)) return rawUrl;
  if (rawUrl.startsWith("/")) return `${API_BASE_URL}${rawUrl}`;
  return `${API_BASE_URL}/${rawUrl}`;
}

function parseFilenameFromDisposition(disposition: string | null): string | null {
  if (!disposition) return null;
  const utf8Match = disposition.match(/filename\*=UTF-8''([^;\s]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1]);
    } catch {
      return utf8Match[1];
    }
  }
  const asciiMatch = disposition.match(/filename="?([^";]+)"?/i);
  return asciiMatch?.[1] ?? null;
}

/**
 * 60초 1회용 다운로드 티켓을 발급받아 실제 파일 다운로드를 실행한다.
 */
export async function downloadWithTicket(
  getTicket: () => Promise<DownloadTicket>,
  fallbackFilename?: string,
): Promise<void> {
  const ticketInfo = await getTicket();
  const rawUrl = ticketInfo.download_url ?? ticketInfo.downloadUrl;
  if (!rawUrl) {
    throw new ApiError({
      status: 500,
      errorCode: "MISSING_DOWNLOAD_URL",
      message: "다운로드 주소를 받지 못했습니다.",
    });
  }

  const resolvedUrl = resolveDownloadUrl(rawUrl);
  const res = await fetch(resolvedUrl, { method: "GET" });
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  const blob = await res.blob();
  const filename =
    parseFilenameFromDisposition(res.headers.get("content-disposition")) ??
    ticketInfo.file_name ??
    fallbackFilename ??
    "download";

  const objectUrl = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = filename;
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }
}

export type SseHandlers = {
  /** SSE 스트림 경로 (기본: `/notifications/stream`) */
  streamPath?: string;
  onOpen?: (event: Event) => void;
  onMessage?: (event: MessageEvent<string>) => void;
  onError?: (event: Event) => void;
  events?: Record<string, (event: MessageEvent<string>) => void>;
};

/**
 * 1회용 SSE 티켓을 발급받아 `EventSource` 스트림을 구독한다.
 * 반환된 cleanup 함수를 호출하면 연결이 해제된다.
 */
export function subscribeSseWithTicket(
  getTicket: () => Promise<SseTicket>,
  handlers: SseHandlers = {},
): () => void {
  let closed = false;
  let source: EventSource | null = null;
  const streamPath = handlers.streamPath ?? "/notifications/stream";

  void (async () => {
    try {
      const { ticket } = await getTicket();
      if (closed || !ticket) return;
      const url = buildApiUrl(streamPath, { ticket });
      source = new EventSource(url);

      if (handlers.onOpen) source.onopen = handlers.onOpen;
      if (handlers.onMessage) source.onmessage = handlers.onMessage;
      if (handlers.onError) source.onerror = handlers.onError;

      if (handlers.events) {
        for (const [eventName, listener] of Object.entries(handlers.events)) {
          source.addEventListener(eventName, listener as EventListener);
        }
      }
    } catch (error) {
      if (!closed && handlers.onError) {
        handlers.onError(new ErrorEvent("error", { error }));
      }
    }
  })();

  return () => {
    closed = true;
    source?.close();
    source = null;
  };
}

/**
 * 낙관적 락 충돌(HTTP 409 / OPTIMISTIC_LOCK_CONFLICT / CONFLICT) 여부를 판별한다.
 */
export function isOptimisticLockConflict(err: unknown): boolean {
  if (!(err instanceof ApiError)) return false;
  if (err.status === 409) return true;
  const code = err.errorCode.toUpperCase();
  return code === "OPTIMISTIC_LOCK_CONFLICT" || code === "CONFLICT" || code === "VERSION_CONFLICT";
}

/**
 * 낙관적 락 요청 본문에 `version` 필드를 병합한다.
 */
export function withVersion<T extends Record<string, unknown>>(
  payload: T,
  version: number,
): T & { version: number } {
  return { ...payload, version };
}

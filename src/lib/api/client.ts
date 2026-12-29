/**
 * Meister V2 HTTP 클라이언트.
 * - SrFormat<T> 봉투 언래핑 및 ApiError 정규화
 * - Bearer Access Token 자동 첨부 + 401 Single-Flight Refresh Token Rotation (탭 간 잠금 포함)
 * - 연결 실패·시간 초과를 ApiError(status 0)로 정규화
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
  /** 응답을 기다리는 최대 시간. 기본값은 조회 60초, 그 외 180초 */
  timeoutMs?: number;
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

const READ_TIMEOUT_MS = 60_000;
const WRITE_TIMEOUT_MS = 180_000;
const REFRESH_TIMEOUT_MS = 15_000;
const REFRESH_LOCK_NAME = "meister-refresh";

/** 서버에 닿지 못했거나 서버가 잠시 응답하지 못한 오류. 로그인 정보를 지울 이유가 되지 않는다. */
export function isTransientError(err: unknown): boolean {
  if (!(err instanceof ApiError)) return true;
  return err.status === 0 || err.status === 408 || err.status === 429 || err.status >= 500;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const callerSignal = init.signal;
  const abortFromCaller = () => controller.abort(callerSignal?.reason);
  if (callerSignal?.aborted) abortFromCaller();
  else callerSignal?.addEventListener("abort", abortFromCaller, { once: true });

  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (callerSignal?.aborted) throw err;
    const isRead = !init.method || init.method === "GET";
    throw new ApiError({
      status: 0,
      errorCode: timedOut ? "TIMEOUT" : "NETWORK_ERROR",
      message: !timedOut
        ? "서버에 연결하지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요."
        : isRead
          ? "서버 응답이 너무 늦습니다. 잠시 후 다시 시도해 주세요."
          : "처리 결과를 확인하지 못했습니다. 새로고침해 반영되었는지 먼저 확인해 주세요.",
    });
  } finally {
    clearTimeout(timer);
    callerSignal?.removeEventListener("abort", abortFromCaller);
  }
}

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

function fallbackErrorMessage(status: number): string {
  if (status === 401) return "로그인이 필요합니다. 다시 로그인해 주세요.";
  if (status === 403) return "이 작업을 할 권한이 없습니다.";
  if (status === 404) return "요청한 정보를 찾을 수 없습니다.";
  if (status === 409) return "다른 작업으로 내용이 변경되었습니다. 새로고침한 뒤 다시 시도해 주세요.";
  if (status === 413) return "파일이 너무 큽니다. 더 작은 파일로 올려 주세요.";
  if (status === 429) return "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.";
  if (status >= 500) return "서버에 문제가 있습니다. 잠시 후 다시 시도해 주세요.";
  return "요청 처리 중 오류가 발생했습니다.";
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
      fallbackErrorMessage(res.status);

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
    // 본문이 JSON이 아니면 프록시의 HTML이나 영문 상태 문구이므로 그대로 보이지 않는다.
    message: fallbackErrorMessage(res.status),
    requestId,
  });
}

/** 여러 탭이 같은 리프레시 토큰을 동시에 쓰지 않도록 한 번에 한 탭만 갱신한다. */
async function withRefreshLock<T>(task: () => Promise<T>): Promise<T> {
  // navigator.locks는 HTTPS(또는 localhost)에서만 쓸 수 있다.
  if (typeof navigator === "undefined" || !navigator.locks) return task();
  return navigator.locks.request(REFRESH_LOCK_NAME, task) as Promise<T>;
}

/** 서버가 토큰을 거절하면 null, 서버에 닿지 못하면 ApiError를 던진다. */
async function requestRefresh(refreshToken: string): Promise<RefreshTokens | null> {
  const res = await fetchWithTimeout(
    buildApiUrl("/auth/refresh"),
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
    },
    REFRESH_TIMEOUT_MS,
  );
  if (!res.ok) {
    const error = await parseErrorResponse(res);
    if (isTransientError(error)) throw error;
    return null;
  }
  const json = (await res.json().catch(() => null)) as SrFormat<RefreshTokens> | null;
  if (!json?.data?.access_token || !json.data.refresh_token) {
    throw new ApiError({
      status: 502,
      errorCode: "INVALID_REFRESH_RESPONSE",
      message: "로그인 상태를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.",
    });
  }
  return json.data;
}

async function rotateRefreshToken(): Promise<string | null> {
  return withRefreshLock(async () => {
    const refreshToken = authHooks.getRefreshToken();
    if (!refreshToken) {
      authHooks.onSessionExpired();
      return null;
    }

    let tokens = await requestRefresh(refreshToken);
    if (!tokens) {
      // 다른 탭이 그 사이에 토큰을 바꿨다면 새 토큰으로 한 번 더 시도한다.
      if (authHooks.getRefreshToken() === refreshToken) {
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
      const latest = authHooks.getRefreshToken();
      if (latest && latest !== refreshToken) tokens = await requestRefresh(latest);
    }
    if (!tokens) {
      authHooks.onSessionExpired();
      return null;
    }

    authHooks.onTokensRefreshed(tokens);
    return tokens.access_token;
  });
}

/**
 * Single-flight Refresh Token Rotation.
 * 동시 다발적인 401 응답이 와도 `/auth/refresh` 호출은 1번만 수행한다.
 * - 서버가 토큰을 거절하면 세션을 끝내고 null을 반환한다.
 * - 네트워크 장애나 5xx면 로그인 정보를 그대로 두고 ApiError를 던진다.
 */
export function refreshAccessTokenSingleFlight(): Promise<string | null> {
  inflightRefresh ??= rotateRefreshToken().finally(() => {
    inflightRefresh = null;
  });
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

  const method = options.method ?? "GET";
  return fetchWithTimeout(
    url,
    { method, headers, body, signal: options.signal },
    options.timeoutMs ?? (method === "GET" ? READ_TIMEOUT_MS : WRITE_TIMEOUT_MS),
  );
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

/** 서버가 자기 주소를 붙여 준 다운로드 링크도 화면과 같은 주소의 프록시를 거치게 한다. */
export function resolveDownloadUrl(rawUrl: string): string {
  if (/^https?:\/\//i.test(rawUrl)) {
    const { pathname, search } = new URL(rawUrl);
    return pathname.startsWith("/api/v2/")
      ? `${API_BASE_URL}${pathname.slice("/api/v2".length)}${search}`
      : rawUrl;
  }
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
export async function fetchWithTicket(
  getTicket: () => Promise<DownloadTicket>,
  fallbackFilename?: string,
): Promise<{ blob: Blob; filename: string }> {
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
  const res = await fetchWithTimeout(resolvedUrl, { method: "GET" }, WRITE_TIMEOUT_MS);
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  const blob = await res.blob();
  const filename =
    parseFilenameFromDisposition(res.headers.get("content-disposition")) ??
    ticketInfo.file_name ??
    fallbackFilename ??
    "download";
  return { blob, filename };
}

/** 1회용 티켓으로 파일을 받아 저장한다. */
export async function downloadWithTicket(
  getTicket: () => Promise<DownloadTicket>,
  fallbackFilename?: string,
): Promise<void> {
  const { blob, filename } = await fetchWithTicket(getTicket, fallbackFilename);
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

const SSE_MAX_RETRIES = 5;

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
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let failures = 0;
  const streamPath = handlers.streamPath ?? "/notifications/stream";

  // 티켓은 한 번만 쓸 수 있어 브라우저의 자동 재연결은 항상 실패한다. 끊기면 새 티켓으로 다시 연결한다.
  const scheduleReconnect = () => {
    source?.close();
    source = null;
    if (closed || failures >= SSE_MAX_RETRIES) return;
    const delay = Math.min(30_000, 1_000 * 2 ** failures);
    failures += 1;
    retryTimer = setTimeout(() => void connect(), delay);
  };

  const connect = async () => {
    try {
      const { ticket } = await getTicket();
      if (closed || !ticket) return;
      const stream = new EventSource(buildApiUrl(streamPath, { ticket }));
      source = stream;

      stream.onopen = (event) => {
        failures = 0;
        handlers.onOpen?.(event);
      };
      if (handlers.onMessage) stream.onmessage = handlers.onMessage;
      stream.onerror = (event) => {
        handlers.onError?.(event);
        scheduleReconnect();
      };
      for (const [eventName, listener] of Object.entries(handlers.events ?? {})) {
        stream.addEventListener(eventName, listener as EventListener);
      }
    } catch (error) {
      if (closed) return;
      handlers.onError?.(new ErrorEvent("error", { error }));
      scheduleReconnect();
    }
  };

  void connect();

  return () => {
    closed = true;
    if (retryTimer) clearTimeout(retryTimer);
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

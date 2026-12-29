import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import {
  apiGet,
  ApiError,
  configureAuthClient,
  isTransientError,
  resolveDownloadUrl,
} from "../src/lib/api/client.ts";

const originalFetch = globalThis.fetch;

type Reply = { status: number; body?: unknown; type?: string } | "offline";

let refreshToken: string | null;
let accessToken: string | null;
let expiredCount: number;
let refreshCalls: string[];

const json = (data: unknown) => ({ status: 200, body: { status: 200, data } });

/** 경로별 응답을 정한다. 갱신 요청은 보낸 토큰을 기록한다. */
function serve(handlers: {
  data: (authorization: string | null) => Reply;
  refresh?: (token: string) => Reply;
}) {
  globalThis.fetch = async (input, init) => {
    let reply: Reply;
    if (String(input).endsWith("/auth/refresh")) {
      const { refresh_token } = JSON.parse(String(init?.body));
      refreshCalls.push(refresh_token);
      reply = handlers.refresh?.(refresh_token) ?? { status: 401 };
    } else {
      reply = handlers.data(new Headers(init?.headers).get("Authorization"));
    }
    if (reply === "offline") throw new TypeError("fetch failed");
    const type = reply.type ?? "application/json";
    const body = type === "application/json" ? JSON.stringify(reply.body ?? {}) : String(reply.body);
    return new Response(body, { status: reply.status, headers: { "content-type": type } });
  };
}

beforeEach(() => {
  refreshToken = "r1";
  accessToken = "old";
  expiredCount = 0;
  refreshCalls = [];
  configureAuthClient({
    getAccessToken: () => accessToken,
    getRefreshToken: () => refreshToken,
    onTokensRefreshed: (tokens) => {
      accessToken = tokens.access_token;
      refreshToken = tokens.refresh_token;
    },
    onSessionExpired: () => {
      expiredCount += 1;
      refreshToken = null;
    },
  });
});

afterEach(() => {
  globalThis.fetch = originalFetch;
});

const acceptOnly = (token: string) => (authorization: string | null) =>
  authorization === `Bearer ${token}` ? json("ok") : { status: 401 };

test("여러 요청이 동시에 401을 받아도 토큰은 한 번만 갱신한다", async () => {
  serve({
    data: acceptOnly("new"),
    refresh: () => json({ access_token: "new", refresh_token: "r2" }),
  });
  assert.deepEqual(await Promise.all([apiGet("/a"), apiGet("/b"), apiGet("/c")]), ["ok", "ok", "ok"]);
  assert.deepEqual(refreshCalls, ["r1"]);
  assert.equal(expiredCount, 0);
});

for (const [name, reply] of [
  ["서버가 503을 주면", { status: 503 }],
  ["연결이 끊기면", "offline"],
] as const) {
  test(`갱신 중 ${name} 로그인 정보를 지우지 않는다`, async () => {
    serve({ data: acceptOnly("new"), refresh: () => reply });
    await assert.rejects(apiGet("/a"), (err) => isTransientError(err));
    assert.equal(expiredCount, 0);
    assert.equal(refreshToken, "r1");
  });
}

test("서버가 토큰을 거절하면 세션을 끝낸다", async () => {
  serve({ data: acceptOnly("new"), refresh: () => ({ status: 401 }) });
  await assert.rejects(apiGet("/a"), (err) => err instanceof ApiError && err.status === 401);
  assert.equal(expiredCount, 1);
});

test("다른 탭이 먼저 토큰을 바꿨으면 새 토큰으로 이어 간다", async () => {
  serve({
    data: acceptOnly("new"),
    refresh: (token) => {
      if (token === "r2") return json({ access_token: "new", refresh_token: "r3" });
      refreshToken = "r2";
      return { status: 401 };
    },
  });
  assert.equal(await apiGet("/a"), "ok");
  assert.deepEqual(refreshCalls, ["r1", "r2"]);
  assert.equal(expiredCount, 0);
});

test("프록시의 HTML 오류 화면을 그대로 보이지 않는다", async () => {
  serve({ data: () => ({ status: 502, body: "<html>Bad Gateway</html>", type: "text/html" }) });
  await assert.rejects(apiGet("/a"), (err) => err instanceof ApiError && !err.message.includes("<"));
});

test("서버 주소가 붙은 다운로드 링크는 프록시 경로로 바꾼다", () => {
  assert.equal(
    resolveDownloadUrl("http://backend:8000/api/v2/uploads/1?ticket=t"),
    "/api/v2/uploads/1?ticket=t",
  );
  assert.equal(resolveDownloadUrl("/uploads/1"), "/api/v2/uploads/1");
  assert.equal(resolveDownloadUrl("https://files.example.com/1"), "https://files.example.com/1");
});

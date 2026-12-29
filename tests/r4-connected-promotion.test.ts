import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { configureAuthClient } from "../src/lib/api/client.ts";
import {
  applyDefaultPromotions,
  applyThirdGradeGraduation,
  promotionsApi,
  toConnectedDraftRows,
  validateAndBuildConnectedEntries,
  type SourceRosterStudent,
} from "../src/lib/api/endpoints/promotions.ts";

const originalFetch = globalThis.fetch;

beforeEach(() => {
  configureAuthClient({
    getAccessToken: () => "test-token",
    getRefreshToken: () => null,
    onTokensRefreshed: () => undefined,
    onSessionExpired: () => undefined,
  });
});

afterEach(() => {
  globalThis.fetch = originalFetch;
});

const sampleRoster: SourceRosterStudent[] = [
  {
    student_id: 101,
    student_uid: "20260101",
    name: "홍길동",
    current_grade: 1,
    current_class: 1,
    current_number: 1,
    department: "소프트웨어개발과",
    enrollment_status: "ENROLLED",
  },
  {
    student_id: 102,
    student_uid: "20250203",
    name: "김영희",
    current_grade: 2,
    current_class: 2,
    current_number: 3,
    department: "임베디드소프트웨어과",
    enrollment_status: "ENROLLED",
  },
  {
    student_id: 103,
    student_uid: "20240305",
    name: "이철수",
    current_grade: 3,
    current_class: 1,
    current_number: 5,
    department: "소프트웨어개발과",
    enrollment_status: "ENROLLED",
  },
];

test("연속 연결 입력 기본 채우기 및 유효성 검증이 정상 진급·졸업 엔트리를 생성한다", () => {
  const initial = toConnectedDraftRows(sampleRoster);
  const filled = applyDefaultPromotions(initial);

  // 1학년 -> 2학년 3반 5번으로 반/번호 조정
  filled[0] = { ...filled[0], next_grade: "2", next_class: "3", next_number: "5" };

  const { entries, errors } = validateAndBuildConnectedEntries(filled);
  assert.deepEqual(errors, []);
  assert.equal(entries.length, 3);
  assert.deepEqual(entries[0], {
    student_id: 101,
    current_grade: 1,
    current_class: 1,
    current_number: 1,
    next_grade: 2,
    next_class: 3,
    next_number: 5,
    department: "소프트웨어개발과",
    action: "PROMOTE",
  });
  assert.equal(entries[1].action, "PROMOTE");
  assert.equal(entries[1].next_grade, 3);
  assert.equal(entries[2].action, "GRADUATE");
  assert.equal(entries[2].next_grade, null);
});

test("부분 입력, 비정상 학년 진급, 중복 진급 자리, 비3학년 졸업은 오류를 반환한다", () => {
  const base = toConnectedDraftRows(sampleRoster);

  // 1) 부분 입력
  const partial = base.map((r, i) => (i === 0 ? { ...r, next_grade: "2" } : r));
  assert.ok(validateAndBuildConnectedEntries(partial).errors[0].includes("모두 입력"));

  // 2) 1학년 -> 3학년 비정상 진급
  const invalidJump = base.map((r, i) =>
    i === 0 ? { ...r, next_grade: "3", next_class: "1", next_number: "1" } : r,
  );
  assert.ok(validateAndBuildConnectedEntries(invalidJump).errors[0].includes("유효하지 않은 진급"));

  // 3) 중복 진급 자리 (2학년 3반 5번)
  const duplicateSeat = base.map((r, i) =>
    i === 0
      ? { ...r, next_grade: "2", next_class: "3", next_number: "5" }
      : i === 1
        ? { ...r, current_grade: "1", next_grade: "2", next_class: "3", next_number: "5" }
        : r,
  );
  assert.ok(validateAndBuildConnectedEntries(duplicateSeat).errors[0].includes("중복된 진급"));

  // 4) 1학년을 졸업으로 설정
  const badGraduate = base.map((r, i) =>
    i === 0 ? { ...r, action: "GRADUATE" as const } : r,
  );
  assert.ok(validateAndBuildConnectedEntries(badGraduate).errors[0].includes("3학년"));
});

test("3학년 졸업 일괄 적용은 3학년만 GRADUATE로 설정한다", () => {
  const rows = applyThirdGradeGraduation(toConnectedDraftRows(sampleRoster));
  assert.equal(rows[0].action, "");
  assert.equal(rows[1].action, "");
  assert.equal(rows[2].action, "GRADUATE");
  assert.equal(rows[2].next_grade, "");
});

test("promotionsApi.sourceRoster와 submitConnectedAssignments가 정확한 API 계약을 호출한다", async () => {
  const calls: Array<{ url: string; method: string; body?: unknown }> = [];
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ url, method, body });

    if (url.includes("/admin/promotions/source-roster")) {
      return new Response(JSON.stringify({ status: 200, data: sampleRoster }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }
    return new Response(
      JSON.stringify({
        status: 200,
        data: { roster_token: "tok-2027", parsed_students_count: 3 },
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  };

  const roster = await promotionsApi.sourceRoster(2027);
  assert.equal(roster.length, 3);
  assert.ok(calls[0].url.endsWith("/admin/promotions/source-roster?target_year=2027"));

  const { entries } = validateAndBuildConnectedEntries(
    applyDefaultPromotions(toConnectedDraftRows(roster)),
  );
  const uploaded = await promotionsApi.submitConnectedAssignments({
    target_year: 2027,
    entries,
  });
  assert.equal(uploaded.roster_token, "tok-2027");
  assert.equal(uploaded.parsed_students_count, 3);
  assert.equal(calls[1].method, "POST");
  assert.ok(calls[1].url.endsWith("/admin/promotions/assignments/connected"));
});

import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import {
  filterAndSortRoster,
  loadStudents,
  sortStudents,
  type ClassStudentRow,
} from "../src/app/teacher/students/students.ts";
import { configureAuthClient } from "../src/lib/api/client.ts";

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

const rosterSample: ClassStudentRow[] = [
  {
    student_id: 1,
    name: "강일",
    grade: 1,
    class_no: 1,
    number: 1,
    total_score: 210,
    cert_status: "미달성",
    pending_submissions: 0,
    net_demerit: 0,
    volunteer_hours: 10,
  },
  {
    student_id: 2,
    name: "이이",
    grade: 2,
    class_no: 1,
    number: 2,
    total_score: 340,
    cert_status: "달성",
    pending_submissions: 0,
    net_demerit: 0,
    volunteer_hours: 45,
  },
  {
    student_id: 3,
    name: "박삼",
    grade: 2,
    class_no: 2,
    number: 1,
    total_score: 280,
    cert_status: "검토중",
    pending_submissions: 1,
    net_demerit: 2,
    volunteer_hours: 30,
  },
  {
    student_id: 4,
    name: "최사",
    grade: 2,
    class_no: 2,
    number: 2,
    total_score: 340,
    cert_status: "달성",
    pending_submissions: 0,
    net_demerit: 0,
    volunteer_hours: 50,
  },
];

test("학년을 선택하고 반을 전체로 두면 해당 학년 전체 학생이 조회된다", () => {
  const grade2All = filterAndSortRoster(rosterSample, {
    grade: 2,
    classNo: null,
  });
  assert.deepEqual(
    grade2All.map((s) => s.student_id),
    [2, 3, 4],
  );

  const grade2Class2 = filterAndSortRoster(rosterSample, {
    grade: 2,
    classNo: 2,
  });
  assert.deepEqual(
    grade2Class2.map((s) => s.student_id),
    [3, 4],
  );

  const allGradesClass1 = filterAndSortRoster(rosterSample, {
    grade: null,
    classNo: 1,
  });
  assert.deepEqual(
    allGradesClass1.map((s) => s.student_id),
    [1, 2],
  );
});

test("점수순(높은순/낮은순)과 학번순 정렬이 정확히 동작한다", () => {
  const desc = sortStudents(rosterSample, "score_desc");
  // 동점(340점)인 2102, 2202는 학번 오름차순으로 정렬
  assert.deepEqual(
    desc.map((s) => s.student_id),
    [2, 4, 3, 1],
  );

  const asc = sortStudents(rosterSample, "score_asc");
  assert.deepEqual(
    asc.map((s) => s.student_id),
    [1, 3, 2, 4],
  );

  const byNum = sortStudents([...rosterSample].reverse(), "student_number");
  assert.deepEqual(
    byNum.map((s) => s.student_id),
    [1, 2, 3, 4],
  );
});

test("loadStudents가 sort_by 파라미터를 서버에 전달하고 정렬 결과를 유지한다", async () => {
  const urls: string[] = [];
  globalThis.fetch = async (input) => {
    urls.push(String(input));
    return new Response(
      JSON.stringify({
        status: 200,
        data: [rosterSample[1], rosterSample[3], rosterSample[2], rosterSample[0]],
        metadata: { total_elements: 4 },
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  };

  const result = await loadStudents(2026, "score_desc");
  assert.equal(urls.length, 1);
  assert.ok(urls[0].includes("sort_by=score_desc"));
  assert.deepEqual(
    result.items.map((s) => s.student_id),
    [2, 4, 3, 1],
  );
});

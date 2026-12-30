import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  filterAndSortRoster,
  sortRoster,
  type ClassStudentRow,
} from "../src/app/teacher/students/students.ts";

const FE_ROOT = path.resolve(import.meta.dirname, "..");

const sampleRoster: ClassStudentRow[] = [
  {
    student_id: 1,
    name: "홍길동",
    grade: 1,
    class_no: 2,
    number: 5,
    total_score: 42.5,
    cert_status: "미달성",
    pending_submissions: 2,
    net_demerit: 12,
    volunteer_hours: 10,
  },
  {
    student_id: 2,
    name: "강감찬",
    grade: 1,
    class_no: 1,
    number: 1,
    total_score: 88,
    cert_status: "달성",
    pending_submissions: 0,
    net_demerit: 0,
    volunteer_hours: 45,
  },
  {
    student_id: 3,
    name: "이순신",
    grade: 2,
    class_no: 1,
    number: 3,
    total_score: 65,
    cert_status: "검토중",
    pending_submissions: 5,
    net_demerit: 3,
    volunteer_hours: 25,
  },
];

test("sortRoster가 학번, 이름, 총점, 심사 대기, 봉사시간, 순벌점, 인증 상태별 오름/내림차순을 지원한다", () => {
  assert.deepEqual(
    sortRoster(sampleRoster, "student_number", "asc").map((s) => s.student_id),
    [2, 1, 3],
  );
  assert.deepEqual(
    sortRoster(sampleRoster, "student_number", "desc").map((s) => s.student_id),
    [3, 1, 2],
  );

  assert.deepEqual(
    sortRoster(sampleRoster, "name", "asc").map((s) => s.name),
    ["강감찬", "이순신", "홍길동"],
  );
  assert.deepEqual(
    sortRoster(sampleRoster, "name", "desc").map((s) => s.name),
    ["홍길동", "이순신", "강감찬"],
  );

  assert.deepEqual(
    sortRoster(sampleRoster, "total_score", "desc").map((s) => s.student_id),
    [2, 3, 1],
  );
  assert.deepEqual(
    sortRoster(sampleRoster, "pending_submissions", "desc").map((s) => s.student_id),
    [3, 1, 2],
  );
  assert.deepEqual(
    sortRoster(sampleRoster, "volunteer_hours", "asc").map((s) => s.student_id),
    [1, 3, 2],
  );
  assert.deepEqual(
    sortRoster(sampleRoster, "net_demerit", "desc").map((s) => s.student_id),
    [1, 3, 2],
  );
  assert.deepEqual(
    sortRoster(sampleRoster, "cert_status", "asc").map((s) => s.student_id),
    [2, 3, 1],
  );
  assert.deepEqual(
    sortRoster(sampleRoster, "cert_status", "desc").map((s) => s.student_id),
    [1, 3, 2],
  );
  assert.deepEqual(sortRoster([], "name", "asc"), []);

  const withInProgress = [
    { ...sampleRoster[0], cert_status: "미달성" },
    { ...sampleRoster[1], cert_status: "달성" },
    { ...sampleRoster[2], cert_status: "심사진행중" },
  ];
  assert.deepEqual(
    sortRoster(withInProgress, "cert_status", "asc").map((s) => s.student_id),
    [2, 3, 1],
  );
});

test("filterAndSortRoster가 심사 대기만, 순벌점 이상, 학년·반, 검색어 필터와 정렬을 조합한다", () => {
  const pendingFiltered = filterAndSortRoster(sampleRoster, {
    onlyPending: true,
    sortKey: "pending_submissions",
    sortDir: "desc",
  });
  assert.deepEqual(
    pendingFiltered.map((s) => s.student_id),
    [3, 1],
  );

  const demeritFiltered = filterAndSortRoster(sampleRoster, {
    minDemerit: 10,
    grades: [1],
    sortKey: "net_demerit",
    sortDir: "desc",
  });
  assert.deepEqual(
    demeritFiltered.map((s) => s.student_id),
    [1],
  );
});

test("관리자 대시보드 명단 표에 항목별 정렬 및 필터링 UI가 있다", () => {
  const adminPage = fs.readFileSync(path.join(FE_ROOT, "src/app/admin/page.tsx"), "utf8");
  assert.match(adminPage, /aria-sort/);
  assert.match(adminPage, /aria-label="인증 상태 필터"/);
  assert.match(adminPage, /aria-label="순벌점 필터"/);
  assert.match(adminPage, /심사 대기만/);
  assert.match(adminPage, /aria-label="정렬 기준"/);
  assert.match(adminPage, /조건 초기화/);
});

test("교사 화면 학생별 승인 실적에 승인자 및 세부 내용·중복 확인이 표시된다", () => {
  const studentDetail = fs.readFileSync(
    path.join(FE_ROOT, "src/app/teacher/students/[studentId]/student-detail-client.tsx"),
    "utf8",
  );
  const evidenceReview = fs.readFileSync(
    path.join(FE_ROOT, "src/app/teacher/evidence/evidence-review.tsx"),
    "utf8",
  );
  const submissionReview = fs.readFileSync(
    path.join(FE_ROOT, "src/app/teacher/evidence/submission-review.tsx"),
    "utf8",
  );
  const recordDialog = fs.readFileSync(
    path.join(FE_ROOT, "src/components/dialogs/record-register-dialog.tsx"),
    "utf8",
  );

  assert.match(studentDetail, /승인자:/);
  assert.match(studentDetail, /achieved_value/);
  assert.match(evidenceReview, /승인자:/);
  assert.match(submissionReview, /label="승인자"/);
  assert.match(submissionReview, /이 학생의 기존 승인 실적/);
  assert.match(recordDialog, /기존 승인 실적/);
  assert.match(recordDialog, /승인자:/);
});

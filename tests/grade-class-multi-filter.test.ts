import assert from "node:assert/strict";
import test from "node:test";
import { filterAndSortRoster } from "../src/app/teacher/students/students.ts";

const sample = [
  { student_id: 1, name: "김일", grade: 1, class_no: 1, number: 1, total_score: 10, cert_status: "달성" },
  { student_id: 2, name: "김이", grade: 1, class_no: 2, number: 1, total_score: 20, cert_status: "달성" },
  { student_id: 3, name: "박일", grade: 2, class_no: 1, number: 1, total_score: 30, cert_status: "미달성" },
  { student_id: 4, name: "최삼", grade: 3, class_no: 3, number: 1, total_score: 40, cert_status: "미달성" },
];

test("filterAndSortRoster supports multi-select grades and classNos", () => {
  const multi = filterAndSortRoster(sample, {
    grades: [1, 3],
    classNos: [1, 3],
  });
  assert.deepEqual(
    multi.map((s) => s.student_id),
    [1, 4],
  );

  const gradesOnly = filterAndSortRoster(sample, { grades: [1, 2] });
  assert.deepEqual(
    gradesOnly.map((s) => s.student_id),
    [1, 2, 3],
  );
});

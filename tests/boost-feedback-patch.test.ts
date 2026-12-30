import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { simulateVolunteerScore } from "../src/app/student/volunteer/volunteer-simulator.ts";
import { roles } from "../src/lib/roles.ts";

const FE_ROOT = path.resolve(import.meta.dirname, "..");

test("교사 네비게이션에 출결 관리와 성적·실적 등록이 포함되고 관리자 일괄 등록은 계정 생성 중심으로 정리된다", () => {
  const teacherHrefs = roles.teacher.nav.map((item) => item.href);
  assert.equal(teacherHrefs.includes("/teacher/attendance"), true);
  assert.equal(teacherHrefs.includes("/teacher/grades"), true);

  const importWorkspace = fs.readFileSync(
    path.join(FE_ROOT, "src/app/admin/import/import-workspace.tsx"),
    "utf8",
  );
  const excelSections = fs.readFileSync(
    path.join(FE_ROOT, "src/app/admin/import/excel-sections.tsx"),
    "utf8",
  );
  assert.doesNotMatch(importWorkspace, /AttendanceListSection/);
  assert.doesNotMatch(excelSections, /성적 · 출결 · 실적/);
  assert.match(excelSections, /학생 · 교사 명단/);
});

test("상벌점 내역 섹션에 학년·반 필터가 포함되어 있다", () => {
  const pointsWorkspace = fs.readFileSync(
    path.join(FE_ROOT, "src/app/teacher/points/points-workspace.tsx"),
    "utf8",
  );
  assert.match(pointsWorkspace, /useGradeClassFilter/);
  assert.match(pointsWorkspace, /<GradeClassFilter filter=\{classFilter\} \/>/);
  assert.match(pointsWorkspace, /matchesGradeClass/);
});

test("봉사시간 학년별 목표 기준이 설정 모달·교사·학생 화면에 반영되어 있다", () => {
  const endpoint = fs.readFileSync(
    path.join(FE_ROOT, "src/lib/api/endpoints/volunteer.ts"),
    "utf8",
  );
  assert.match(endpoint, /export function goalForGrade/);
  assert.match(endpoint, /grade_1_goal_hours/);
  assert.match(endpoint, /grade_1_target_hours/);

  const dialog = fs.readFileSync(
    path.join(FE_ROOT, "src/components/dialogs/volunteer-criteria-dialog.tsx"),
    "utf8",
  );
  assert.match(dialog, /vol-goal-1/);
  assert.match(dialog, /vol-goal-2/);
  assert.match(dialog, /vol-goal-3/);
  assert.match(dialog, /grade_1_target_hours/);

  const teacherVol = fs.readFileSync(
    path.join(FE_ROOT, "src/app/teacher/volunteer/volunteer-hours.tsx"),
    "utf8",
  );
  assert.match(teacherVol, /goalForGrade/);

  const simGrade1 = simulateVolunteerScore(15, 10, 20);
  assert.equal(simGrade1.recognized_hours_cap, 20);
  assert.equal(simGrade1.max_cert_score, 6);
  assert.equal(simGrade1.projected_score, 6);

  const studentVol = fs.readFileSync(
    path.join(FE_ROOT, "src/app/student/volunteer/student-volunteer-view.tsx"),
    "utf8",
  );
  assert.match(studentVol, /simulateVolunteerScore\(baseHours,\s*additionalHours,\s*maxHours\)/);
  assert.match(studentVol, /calculateVolunteerCertScore\(hours,\s*maxRecognizedHours\)/);
});

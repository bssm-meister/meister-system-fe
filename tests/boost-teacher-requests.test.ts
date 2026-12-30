import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { roles } from "../src/lib/roles.ts";

const FE_ROOT = path.resolve(import.meta.dirname, "..");

test("admin 네비게이션은 일괄 등록 대신 출결 등록과 성적 탭으로 분리되어 있다", () => {
  const labels = roles.admin.nav.map((item) => item.label);
  const hrefs = roles.admin.nav.map((item) => item.href);

  assert.equal(labels.includes("일괄 등록"), false);
  assert.equal(hrefs.includes("/admin/import"), false);

  assert.equal(labels.includes("출결 등록"), true);
  assert.equal(hrefs.includes("/admin/attendance"), true);

  assert.equal(labels.includes("성적"), true);
  assert.equal(hrefs.includes("/admin/grades"), true);
});

test("인성/직업의식 출결 자동 계산 안내와 세부 항목 영역 이동 기능이 기준 설정 화면/모달에 있다", () => {
  const workspace = fs.readFileSync(
    path.join(FE_ROOT, "src/app/admin/criteria/criteria-workspace.tsx"),
    "utf8",
  );
  const dialog = fs.readFileSync(
    path.join(FE_ROOT, "src/components/dialogs/item-edit-dialog.tsx"),
    "utf8",
  );

  assert.match(workspace, /인성\/직업의식/);
  assert.match(workspace, /자동 계산/);
  assert.match(dialog, /인성\/직업의식/);
  assert.match(dialog, /자동 계산/);
  assert.match(dialog, /cfg-area/);
  assert.match(dialog, /area_id/);
});

test("봉사시간 일괄 등록은 봉사시간 관리 화면에 위치하고 정담임·부담임 교사도 사용할 수 있다", () => {
  const volunteerHours = fs.readFileSync(
    path.join(FE_ROOT, "src/app/teacher/volunteer/volunteer-hours.tsx"),
    "utf8",
  );
  const excelSections = fs.readFileSync(
    path.join(FE_ROOT, "src/app/admin/import/excel-sections.tsx"),
    "utf8",
  );

  assert.match(volunteerHours, /봉사시간 일괄 등록/);
  assert.match(volunteerHours, /open\("volunteer-import"\)/);
  assert.match(volunteerHours, /정담임/);
  assert.match(volunteerHours, /부담임/);

  assert.doesNotMatch(excelSections, /봉사활동상황/);
  assert.doesNotMatch(excelSections, /volunteer-import/);
});

test("출결상황 올리기 모달과 출결 목록은 1·2학기 구분 없이 덮어쓰기 및 인성/직업의식 자동 반영을 안내한다", () => {
  const dialog = fs.readFileSync(
    path.join(FE_ROOT, "src/components/dialogs/neis-attendance-import-dialog.tsx"),
    "utf8",
  );
  const listSection = fs.readFileSync(
    path.join(FE_ROOT, "src/app/admin/import/attendance-list-section.tsx"),
    "utf8",
  );
  const workspace = fs.readFileSync(
    path.join(FE_ROOT, "src/app/admin/attendance/attendance-workspace.tsx"),
    "utf8",
  );

  assert.doesNotMatch(dialog, /neis-att-semester/);
  assert.match(dialog, /덮어쓰기/);
  assert.match(dialog, /출결 기록 저장 \(인성\/직업의식 자동 반영\)/);
  assert.match(dialog, /별도 출결 평가 항목에도 점수 반영/);

  assert.doesNotMatch(listSection, /key: "semester"/);
  assert.doesNotMatch(listSection, /\{row\.semester\}학기/);

  assert.match(workspace, /덮어쓰기/);
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import {
  buildRuleConfigFromDraft,
  createRuleConfigDraft,
  getAvailableScoringTypes,
  getFixedScoreValue,
  getLookupTableOptions,
  isDesignatedHourlyItem,
  isVolunteerSubmissionItem,
  validateRuleConfigDraft,
} from "../src/app/admin/criteria/areas.ts";
import {
  VOLUNTEER_MAX_CERT_SCORE,
  VOLUNTEER_MAX_RECOGNIZED_HOURS,
  calculateVolunteerCertScore,
  simulateVolunteerScore,
} from "../src/app/student/volunteer/volunteer-simulator.ts";

const feRoot = path.resolve(import.meta.dirname, "..");

function readSource(relPath: string): string {
  return readFileSync(path.join(feRoot, relPath), "utf8");
}

test("R1-1: 일반 항목은 고정 배점(1)과 구간·등급표 환산(3)만 허용하고 봉사 항목만 시간 비례(4)를 허용한다", () => {
  assert.equal(isDesignatedHourlyItem("전문기술역량", "자격증 취득"), false);
  assert.equal(isDesignatedHourlyItem("인성/직업의식", "그린마일리지 상벌점"), false);
  assert.equal(isDesignatedHourlyItem("인성/직업의식", "교내외 봉사활동"), true);
  assert.equal(isDesignatedHourlyItem("기타 영역", "봉사시간"), true);

  assert.deepEqual(getAvailableScoringTypes("전문기술역량", "자격증"), [1, 3]);
  assert.deepEqual(getAvailableScoringTypes("인성/직업의식", "봉사활동"), [1, 3, 4]);
  // 레거시 항목(예: scoring_type=2)을 수정할 때만 기존 설정 유지용 옵션을 함께 둔다.
  assert.deepEqual(getAvailableScoringTypes("전문기술역량", "대회", 2), [2, 1, 3]);
});

test("R1-1: 구간·등급표(3) 규칙은 등급명과 배점만 채우고 최소/최대를 비워도 저장 가능하다", () => {
  const draft = createRuleConfigDraft(
    {
      table: [
        { label: "최우수상(1위)", score: 40 },
        { label: "우수상", score: 30 },
      ],
    },
    40,
  );
  assert.equal(validateRuleConfigDraft(3, draft), null);
  const built = buildRuleConfigFromDraft(3, draft, 40);
  assert.deepEqual(built.table, [
    { label: "최우수상(1위)", score: 40 },
    { label: "우수상", score: 30 },
  ]);
});

test("R1-2: 고정 배점(1)과 구간·등급표(3) 옵션 추출 및 fallback 라벨 처리", () => {
  assert.equal(getFixedScoreValue({ score: 15 }, 20), 15);
  assert.equal(getFixedScoreValue({ fixed_score: 12 }, 20), 12);
  assert.equal(getFixedScoreValue(null, 20), 20);

  const labeled = getLookupTableOptions({
    table: [
      { label: "대상", score: 40, min: 90, max: 100 },
      { label: "금상", score: 30 },
    ],
  });
  assert.deepEqual(
    labeled.map((o) => ({ label: o.label, displayText: o.displayText, score: o.score })),
    [
      { label: "대상", displayText: "대상 (40점)", score: 40 },
      { label: "금상", displayText: "금상 (30점)", score: 30 },
    ],
  );

  // label이 없을 때는 `${min ?? ""}~${max ?? ""}` 형태로 fallback
  const unlabeled = getLookupTableOptions({
    table: [
      { min: 90, max: 100, score: 40 },
      { min: 80, score: 30 },
      { max: 79, score: 20 },
    ],
  });
  assert.deepEqual(
    unlabeled.map((o) => ({ label: o.label, displayText: o.displayText, score: o.score })),
    [
      { label: "90~100", displayText: "90~100 (40점)", score: 40 },
      { label: "80~", displayText: "80~ (30점)", score: 30 },
      { label: "~79", displayText: "~79 (20점)", score: 20 },
    ],
  );
});

test("R1-2: 고정점수형(disabled input) 및 급간별(select 드롭다운) UI 계약 검증", () => {
  const itemEdit = readSource("src/components/dialogs/item-edit-dialog.tsx");
  assert.match(itemEdit, /getAvailableScoringTypes/);
  assert.match(itemEdit, /isDesignatedHourlyItem/);
  assert.doesNotMatch(itemEdit, /const SCORING_CODES = \[1, 2, 3, 4, 5, 6, 7, 8\]/);

  const recordDialog = readSource("src/components/dialogs/record-register-dialog.tsx");
  assert.match(recordDialog, /isFixedItem[\s\S]*?disabled/);
  assert.match(recordDialog, /isLookupDropdown[\s\S]*?<select/);

  const evidenceDialog = readSource("src/components/dialogs/evidence-submit-dialog.tsx");
  assert.match(evidenceDialog, /isVolunteerSubmissionItem/);
  assert.match(evidenceDialog, /isFixedItem[\s\S]*?disabled/);
  assert.match(evidenceDialog, /isLookupDropdown[\s\S]*?<select/);
  assert.match(evidenceDialog, /form\.append\("achieved_value"/);

  const reviewView = readSource("src/app/teacher/evidence/submission-review.tsx");
  assert.match(reviewView, /isFixedItem[\s\S]*?disabled/);
  assert.match(reviewView, /isLookupDropdown[\s\S]*?<select/);

  const attendanceDialog = readSource("src/components/dialogs/neis-attendance-import-dialog.tsx");
  assert.match(attendanceDialog, /useState\("10"\)/);
  assert.match(attendanceDialog, /useState\("1"\)/);
  assert.match(attendanceDialog, /useState\("0\.2"\)/);
});

test("R1-4: 학생 증빙 제출에서 봉사 항목은 제외된다", () => {
  assert.equal(isVolunteerSubmissionItem("인성/직업의식", { name: "봉사활동", scoring_type: 4 }), true);
  assert.equal(isVolunteerSubmissionItem("인성/직업의식", { name: "교외 봉사", scoring_type: 1 }), true);
  assert.equal(isVolunteerSubmissionItem("전문기술역량", { name: "자격증 취득", scoring_type: 3 }), false);
});

test("R1-4: volunteer-simulator는 80시간=24점 상한으로 저장 없이 모의 계산한다", () => {
  assert.equal(VOLUNTEER_MAX_RECOGNIZED_HOURS, 80);
  assert.equal(VOLUNTEER_MAX_CERT_SCORE, 24);
  assert.equal(calculateVolunteerCertScore(0), 0);
  assert.equal(calculateVolunteerCertScore(10), 3);
  assert.equal(calculateVolunteerCertScore(80), 24);
  assert.equal(calculateVolunteerCertScore(120), 24);

  const sim = simulateVolunteerScore(70, 15);
  assert.deepEqual(sim, {
    current_hours: 70,
    additional_hours: 15,
    projected_hours: 85,
    recognized_hours_cap: 80,
    current_recognized_hours: 70,
    projected_recognized_hours: 80,
    current_score: 21,
    projected_score: 24,
    score_delta: 3,
    max_cert_score: 24,
    is_saved: false,
  });

  // 음수/NaN 입력 방어
  const safe = simulateVolunteerScore(-5, Number.NaN);
  assert.equal(safe.current_hours, 0);
  assert.equal(safe.additional_hours, 0);
  assert.equal(safe.projected_score, 0);
  assert.equal(safe.is_saved, false);
});

test("R1-4: 학생 봉사 화면은 직접 신청/수정/삭제를 제거하고 neisplus.kr 모의 계산기를 제공한다", () => {
  const volunteerView = readSource("src/app/student/volunteer/student-volunteer-view.tsx");
  assert.doesNotMatch(volunteerView, /사전 계획서 신청/);
  assert.doesNotMatch(volunteerView, /봉사활동 신청/);
  assert.doesNotMatch(volunteerView, /deleteRecord|deletePlan/);
  assert.match(volunteerView, /neisplus\.kr/);
  assert.match(volunteerView, /simulateVolunteerScore/);
  assert.match(volunteerView, /저장·제출되지 않는 모의 계산/);

  const applyDialog = readSource("src/components/dialogs/volunteer-apply-dialog.tsx");
  assert.doesNotMatch(applyDialog, /createRecord|createPlan/);
  assert.match(applyDialog, /1365·NEIS 연계/);
});

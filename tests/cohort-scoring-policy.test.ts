import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const volunteerApiSrc = readFileSync(
  new URL("../src/lib/api/endpoints/volunteer.ts", import.meta.url),
  "utf8",
);
const dialogSrc = readFileSync(
  new URL("../src/components/dialogs/volunteer-criteria-dialog.tsx", import.meta.url),
  "utf8",
);

test("volunteer API exposes CohortScoringPolicy and defaultCohortScoringPolicy with 2026 vs 2025/2024 defaults", () => {
  assert.match(volunteerApiSrc, /export type CohortScoringPolicy = \{/);
  assert.match(volunteerApiSrc, /volunteer_mode: "COMBINED" \| "SPLIT"/);
  assert.match(volunteerApiSrc, /blood_donation_mode: "COMBINED" \| "SEPARATE"/);
  assert.match(volunteerApiSrc, /cohort_scoring_policies\?: Record<string, CohortScoringPolicy>/);
  assert.match(volunteerApiSrc, /if \(admissionYear <= 2025\)/);
  assert.match(volunteerApiSrc, /attendance_base_score: 5/);
  assert.match(volunteerApiSrc, /volunteer_mode: "SPLIT"/);
  assert.match(volunteerApiSrc, /blood_donation_mode: "SEPARATE"/);
  assert.match(volunteerApiSrc, /green_mileage_max_score: 5/);
  assert.match(volunteerApiSrc, /attendance_base_score: 10/);
  assert.match(volunteerApiSrc, /volunteer_mode: "COMBINED"/);
  assert.match(volunteerApiSrc, /blood_donation_mode: "COMBINED"/);
  assert.match(volunteerApiSrc, /green_mileage_max_score: 10/);
});

test("volunteer criteria dialog supports admission-year cohort tabs, volunteer split/combined, and blood donation separate/combined toggles", () => {
  assert.match(dialogSrc, /role="tablist"/);
  assert.match(dialogSrc, /입학년도별 인성\/직업의식 배점 기준/);
  assert.match(dialogSrc, /교내\+교외 통합/);
  assert.match(dialogSrc, /교내\/교외 분리/);
  assert.match(dialogSrc, /일반 봉사에 합산/);
  assert.match(dialogSrc, /헌혈 별도 가산/);
  assert.match(dialogSrc, /cohort_scoring_policies: parsedCohorts/);
  assert.match(dialogSrc, /중복 가산되지 않습니다/);
  assert.match(dialogSrc, /parseBoundedNumber/);
  assert.match(dialogSrc, /trimmed === ""/);
});

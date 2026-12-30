import assert from "node:assert/strict";
import { test } from "node:test";
import {
  attendancePolicyFor,
  attendanceScore,
  defaultCohortScoringPolicy,
  type VolunteerCriteriaView,
} from "../src/lib/api/endpoints/volunteer.ts";

const criteria: VolunteerCriteriaView = {
  year: 2026,
  graduation_goal_hours: 80,
  weekday_daily_cap_hours: 2,
  weekday_max_special_cap_hours: 8,
  holiday_daily_cap_hours: 8,
  assistant_semester_cap_hours: 20,
  attendance_base_score: 15,
  attendance_absence_penalty: 2,
  attendance_minor_penalty: 0.5,
};

test("출결 배점은 입학년도별 설정을 쓰고, 없으면 기준 창에 보이는 기본값을 쓴다", () => {
  const saved = { ...defaultCohortScoringPolicy(2025), attendance_base_score: 7 };
  const view = { ...criteria, cohort_scoring_policies: { "2025": saved } };
  assert.equal(attendancePolicyFor(view, 2025).attendance_base_score, 7);
  assert.equal(attendancePolicyFor(view, 2024).attendance_base_score, 5);
  assert.equal(attendancePolicyFor(view, 2026).attendance_base_score, 10);
});

test("입학년도별 배점을 보내지 않는 서버에서는 학년도 배점을 쓴다", () => {
  const policy = attendancePolicyFor(criteria, 2024);
  assert.equal(policy.attendance_base_score, 15);
  assert.equal(attendanceScore(policy, 1, 2), 12);
});

test("출결 점수는 소수 둘째 자리까지 구하고 0점 아래로 내려가지 않는다", () => {
  const policy = defaultCohortScoringPolicy(2026);
  assert.equal(attendanceScore(policy, 0, 0), 10);
  assert.equal(attendanceScore(policy, 1, 2), 8.6);
  assert.equal(attendanceScore(policy, 0, 3), 9.4);
  assert.equal(attendanceScore(policy, 11, 0), 0);
});

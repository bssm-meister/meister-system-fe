import assert from "node:assert/strict";
import test from "node:test";
import { hasConfiguredRuleEntries, isStudentSubmittableArea } from "../src/app/admin/criteria/areas.ts";

test("QA-8: 메타 키만 있는 rule_config는 미설정(false)으로 판별한다", () => {
  assert.equal(hasConfiguredRuleEntries(8, null), false);
  assert.equal(hasConfiguredRuleEntries(8, {}), false);
  assert.equal(
    hasConfiguredRuleEntries(8, {
      rule_type: "MANUAL_RUBRIC",
      legacy_type: "인성/직업의식-체육/음악관련대회",
    }),
    false,
  );
  assert.equal(hasConfiguredRuleEntries(8, { rule_type: "MANUAL_RUBRIC", rubric: [] }), false);
  assert.equal(hasConfiguredRuleEntries(3, { rule_type: "LOOKUP_TABLE", table: [] }), false);
  assert.equal(hasConfiguredRuleEntries(1, { rule_type: "FIXED", max_score: 10 }), false);
});

test("QA-8: 실제 배점 규칙 값이 있는 rule_config는 설정됨(true)으로 판별한다", () => {
  assert.equal(
    hasConfiguredRuleEntries(8, {
      rule_type: "MANUAL_RUBRIC",
      rubric: [{ level: "상", score: 30 }],
    }),
    true,
  );
  assert.equal(
    hasConfiguredRuleEntries(3, {
      table: [{ label: "대상", min: 90, max: 100, score: 30 }],
    }),
    true,
  );
  assert.equal(hasConfiguredRuleEntries(1, { score: 5 }), true);
  assert.equal(hasConfiguredRuleEntries(4, { points_per_hour: 0.3 }), true);
});

test("증빙 제출 영역 필터는 직업기초능력을 제외한다", () => {
  assert.equal(isStudentSubmittableArea("직업기초능력"), false);
  assert.equal(isStudentSubmittableArea("직업 기초 능력"), false);
  assert.equal(isStudentSubmittableArea("전문기술역량"), true);
  assert.equal(isStudentSubmittableArea("외국어능력"), true);
});

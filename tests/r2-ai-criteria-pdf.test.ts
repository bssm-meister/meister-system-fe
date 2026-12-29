import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import {
  isValidMaxScoreInput,
  normalizeAiDraftRuleConfig,
} from "../src/components/dialogs/ai-criteria-pdf-helpers.ts";

const feRoot = path.resolve(import.meta.dirname, "..");

function readSource(relPath: string): string {
  return readFileSync(path.join(feRoot, relPath), "utf8");
}

test("R2: normalizeAiDraftRuleConfig converts scoringType 1 -> 3 -> 1 without stale type mismatch", () => {
  const fixedInitial = normalizeAiDraftRuleConfig(1, 20, { type: "FIXED", score: 20 });
  assert.deepEqual(fixedInitial, { type: "FIXED", score: 20 });

  const convertedToLookup = normalizeAiDraftRuleConfig(3, 20, fixedInitial);
  assert.deepEqual(convertedToLookup, {
    type: "LOOKUP_TABLE",
    table: [{ label: "기본", score: 20 }],
  });
  assert.equal("score" in convertedToLookup, false);

  const convertedBackToFixed = normalizeAiDraftRuleConfig(1, 20, convertedToLookup);
  assert.deepEqual(convertedBackToFixed, { type: "FIXED", score: 20 });
  assert.equal("table" in convertedBackToFixed, false);
});

test("R2: normalizeAiDraftRuleConfig converts scoringType 1 -> 4 and preserves valid unit_score", () => {
  const hourlyDefault = normalizeAiDraftRuleConfig(4, 24, { type: "FIXED", score: 20 });
  assert.deepEqual(hourlyDefault, {
    type: "HOURLY_ACCUMULATED",
    unit_score: 0.3,
    max_score: 24,
  });

  const hourlyPreserved = normalizeAiDraftRuleConfig(4, 30, {
    type: "HOURLY_ACCUMULATED",
    unit_score: 0.5,
    max_score: 24,
  });
  assert.deepEqual(hourlyPreserved, {
    type: "HOURLY_ACCUMULATED",
    unit_score: 0.5,
    max_score: 30,
  });

  const hourlyInvalidUnit = normalizeAiDraftRuleConfig(4, 15, {
    type: "HOURLY_ACCUMULATED",
    unit_score: 0,
    max_score: 24,
  });
  assert.deepEqual(hourlyInvalidUnit, {
    type: "HOURLY_ACCUMULATED",
    unit_score: 0.3,
    max_score: 15,
  });
});

test("R2: normalizeAiDraftRuleConfig handles maxScore updates across scoring types", () => {
  // FIXED: preserves score when valid and <= maxScore, resets to maxScore when exceeding maxScore
  assert.deepEqual(normalizeAiDraftRuleConfig(1, 25, { type: "FIXED", score: 15 }), {
    type: "FIXED",
    score: 15,
  });
  assert.deepEqual(normalizeAiDraftRuleConfig(1, 10, { type: "FIXED", score: 15 }), {
    type: "FIXED",
    score: 10,
  });

  // LOOKUP_TABLE: preserves existing non-empty table
  const existingTable = [
    { label: "대상", score: 40 },
    { label: "금상", score: 30 },
  ];
  assert.deepEqual(
    normalizeAiDraftRuleConfig(3, 50, { type: "LOOKUP_TABLE", table: existingTable }),
    {
      type: "LOOKUP_TABLE",
      table: existingTable,
    },
  );

  // LOOKUP_TABLE: generates default row when previous table is empty
  assert.deepEqual(normalizeAiDraftRuleConfig(3, 18.5, { type: "LOOKUP_TABLE", table: [] }), {
    type: "LOOKUP_TABLE",
    table: [{ label: "기본", score: 18.5 }],
  });
});

test("R2: isValidMaxScoreInput enforces 0 ~ 999.99 and at most 2 decimal places", () => {
  assert.equal(isValidMaxScoreInput("0"), true);
  assert.equal(isValidMaxScoreInput("20"), true);
  assert.equal(isValidMaxScoreInput(" 15.5 "), true);
  assert.equal(isValidMaxScoreInput("24.75"), true);
  assert.equal(isValidMaxScoreInput("999.99"), true);

  assert.equal(isValidMaxScoreInput("10.123"), false);
  assert.equal(isValidMaxScoreInput("0.001"), false);
  assert.equal(isValidMaxScoreInput("-1"), false);
  assert.equal(isValidMaxScoreInput("1000"), false);
  assert.equal(isValidMaxScoreInput(""), false);
  assert.equal(isValidMaxScoreInput("   "), false);
  assert.equal(isValidMaxScoreInput("10."), false);
  assert.equal(isValidMaxScoreInput(".5"), false);
  assert.equal(isValidMaxScoreInput("1e2"), false);
  assert.equal(isValidMaxScoreInput("abc"), false);
});

test("R2: ai-criteria-pdf-dialog enforces ruleConfig normalization, R1 hourly guard, and 2-decimal validation", () => {
  const dialogSource = readSource("src/components/dialogs/ai-criteria-pdf-dialog.tsx");
  assert.match(dialogSource, /isDesignatedHourlyItem/);
  assert.match(dialogSource, /normalizeAiDraftRuleConfig/);
  assert.match(dialogSource, /isValidMaxScoreInput/);
  assert.doesNotMatch(dialogSource, /allowHourly \|\| entry\.scoringType === 4/);
  assert.match(dialogSource, /소수점 둘째 자리까지만 입력할 수 있습니다/);
});

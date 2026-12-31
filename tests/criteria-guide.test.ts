import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { criteriaPdfName, criteriaPdfs, findCriteriaPdf } from "../src/lib/criteria-pdf.ts";
import { groupRulesByPoints } from "../src/lib/points.ts";

test("생활규정은 종류를 나누고 같은 점수끼리 묶어 큰 점수부터 보인다", () => {
  const rules = [
    { name: "지각", type: "DEMERIT", points: 1 },
    { name: "흡연", type: "DEMERIT", points: -8 },
    { name: "무단 외출", type: "DEMERIT", points: 8 },
    { name: "봉사", type: "MERIT", points: 3 },
  ] as const;
  const groups = groupRulesByPoints([...rules], "DEMERIT");
  assert.deepEqual(
    groups.map((group) => [group.points, group.rules.map((rule) => rule.name)]),
    [
      [8, ["흡연", "무단 외출"]],
      [1, ["지각"]],
    ],
  );
});

test("등록한 기준 PDF가 실제로 있고 다른 학년도 것을 대신 보이지 않는다", () => {
  for (const pdf of criteriaPdfs) {
    assert.ok(fs.existsSync(path.resolve(import.meta.dirname, `../public${pdf.url}`)));
  }
  assert.equal(findCriteriaPdf(2025, 1), null);
  assert.equal(
    criteriaPdfName(findCriteriaPdf(2026, 2)!),
    "2026학년도 마이스터 역량 인증제 세부 기준(2학년).pdf",
  );
});

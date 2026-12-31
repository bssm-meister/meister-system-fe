import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { describeRuleRows } from "../src/app/admin/criteria/areas.ts";
import { criteriaPdfName, criteriaPdfs, findCriteriaPdf } from "../src/lib/criteria-pdf.ts";
import { groupRulesByPoints } from "../src/lib/points.ts";
import { inquiryScreen, roles, screenLabel } from "../src/lib/roles.ts";

test("배점 규칙을 유형마다 읽을 수 있는 줄로 나눈다", () => {
  assert.deepEqual(describeRuleRows(1, { score: 10 }), [{ label: "인정되면", value: "10점" }]);
  assert.deepEqual(describeRuleRows(2, { rates: [1, 0.5] }), [
    { label: "점수가 가장 높은 것", value: "100%" },
    { label: "2번째로 높은 것", value: "50%" },
  ]);
  assert.deepEqual(
    describeRuleRows(3, {
      table: [
        { label: "대상", min: 90, max: 100, score: 40 },
        { min: 80, score: 30 },
        { max: 59, score: 5 },
        { label: "N2", score: 20 },
      ],
    }),
    [
      { label: "대상 (90~100)", value: "40점" },
      { label: "80 이상", value: "30점" },
      { label: "59 이하", value: "5점" },
      { label: "N2", value: "20점" },
    ],
  );
  assert.deepEqual(describeRuleRows(4, { unit_score: 0.2 }), [
    { label: "1시간마다", value: "0.2점" },
  ]);
  assert.deepEqual(describeRuleRows(5, { unit_score: 5 }), [{ label: "1건마다", value: "+5점" }]);
  assert.deepEqual(describeRuleRows(5, { base_score: 20, penalty_per_unit: 2 }), [
    { label: "기준 점수", value: "20점" },
    { label: "1건마다", value: "−2점" },
  ]);
  assert.deepEqual(describeRuleRows(6, { weights: { 필기: 0.4, 실기: 0.6 }, bonus: 3 }), [
    { label: "필기", value: "× 0.4" },
    { label: "실기", value: "× 0.6" },
    { label: "가산점", value: "+3점" },
  ]);
  assert.deepEqual(describeRuleRows(7, { cutoffs: [10, 30], scores: [100, 80, 40] }), [
    { label: "상위 10% 이내", value: "100점" },
    { label: "상위 30% 이내", value: "80점" },
    { label: "그 밖", value: "40점" },
  ]);
  assert.deepEqual(describeRuleRows(8, { rubric: [{ level: "상", score: 20 }] }), [
    { label: "상", value: "20점" },
  ]);
});

test("배점 규칙이 비어 있으면 줄을 지어내지 않는다", () => {
  for (const type of [1, 2, 3, 4, 5, 6, 7, 8] as const) {
    assert.deepEqual(describeRuleRows(type, null), []);
    assert.deepEqual(describeRuleRows(type, { rule_type: "FIXED" }), []);
  }
});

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

test("인증 기준이 메뉴에 있고 휴대폰 하단 탭은 더보기까지 다섯 칸을 넘지 않는다", () => {
  assert.equal(screenLabel("/student/criteria"), "인증 기준");
  assert.equal(screenLabel("/teacher/criteria"), "인증 기준");
  for (const { nav } of Object.values(roles)) {
    const tabs = nav.filter((item) => item.tab).length;
    assert.ok(tabs + (tabs < nav.length ? 1 : 0) <= 5);
  }
});

test("문의 창은 보고 있던 화면을 미리 고르고 도움말에서는 비워 둔다", () => {
  assert.equal(inquiryScreen("student", "/student/volunteer"), "/student/volunteer");
  assert.equal(inquiryScreen("teacher", "/teacher/students/12"), "/teacher/students");
  assert.equal(inquiryScreen("student", "/student"), "/student");
  assert.equal(inquiryScreen("student", "/student/help"), "");
  assert.equal(inquiryScreen("student", "/student/mypage"), "");
});

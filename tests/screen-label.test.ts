import assert from "node:assert/strict";
import { test } from "node:test";
import { screenLabel, screensOf } from "../src/lib/roles.ts";

test("신고에 적힌 주소를 화면 이름으로 보인다", () => {
  assert.equal(screenLabel("/student/volunteer"), "봉사시간");
  assert.equal(screenLabel("/teacher/students/12"), "담당 학생");
  assert.equal(screenLabel("/student/help"), "도움말");
  assert.equal(screenLabel("/unknown"), "/unknown");
  for (const { href, label } of screensOf("admin")) assert.equal(screenLabel(href), label);
});

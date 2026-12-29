import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveAfterLogin } from "../src/lib/login-redirect.ts";

test("자기 역할의 화면으로는 돌아간다", () => {
  assert.equal(resolveAfterLogin("teacher", "/teacher/students/52"), "/teacher/students/52");
});

test("외부 주소나 다른 역할의 화면이면 역할 홈으로 보낸다", () => {
  for (const next of [null, "", "/admin", "/teacherx", "//evil.example", "https://evil.example", "javascript:alert(1)"]) {
    assert.equal(resolveAfterLogin("teacher", next), "/teacher");
  }
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { loginPath, readLoginRequest, resolveAfterLogin, signedInPath } from "../src/lib/login-redirect.ts";

test("자기 역할의 화면으로는 돌아간다", () => {
  assert.equal(resolveAfterLogin("teacher", "/teacher/students/52"), "/teacher/students/52");
});

test("고른 탭처럼 주소 뒤에 붙은 조건도 그대로 돌아간다", () => {
  assert.equal(resolveAfterLogin("teacher", "/teacher/evidence?tab=appeal"), "/teacher/evidence?tab=appeal");
  assert.equal(resolveAfterLogin("teacher", "/teacher?tab=x"), "/teacher?tab=x");
  assert.equal(resolveAfterLogin("teacher", "/admin?next=/teacher/"), "/teacher");
});

test("외부 주소나 다른 역할의 화면이면 역할 홈으로 보낸다", () => {
  for (const next of [null, "", "/admin", "/teacherx", "//evil.example", "https://evil.example", "javascript:alert(1)"]) {
    assert.equal(resolveAfterLogin("teacher", next), "/teacher");
  }
});

test("로그인 창 주소에 돌아올 화면과 안내를 담고 그대로 읽는다", () => {
  const url = new URL(loginPath({ next: "/student/points", notice: "passwordReset" }), "http://a");
  assert.equal(url.pathname, "/");
  assert.deepEqual(readLoginRequest(url.searchParams), {
    next: "/student/points",
    notice: "passwordReset",
  });
});

test("로그인 요청이 없는 주소와 모르는 안내는 무시한다", () => {
  assert.equal(readLoginRequest(new URLSearchParams("next=/student")), null);
  assert.deepEqual(readLoginRequest(new URLSearchParams("login=1&notice=x")), {
    next: null,
    notice: null,
  });
});

test("임시 비밀번호를 쓰는 사용자는 비밀번호 변경 화면으로 보낸다", () => {
  assert.equal(signedInPath({ role: "student", must_change_password: true }, "/student/points"), "/change-password");
  assert.equal(signedInPath({ role: "student" }, "/student/points"), "/student/points");
});

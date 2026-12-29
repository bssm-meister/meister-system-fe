import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { resolveAuthenticatedDestination } from "../src/lib/login-redirect.ts";

const feRoot = path.resolve(import.meta.dirname, "..");

function readSource(relPath: string): string {
  return readFileSync(path.join(feRoot, relPath), "utf8");
}

test("R7: resolveAuthenticatedDestination은 역할 홈·비밀번호 변경·next 경로를 정확히 결정한다", () => {
  assert.equal(resolveAuthenticatedDestination({ role: "student" }), "/student");
  assert.equal(resolveAuthenticatedDestination({ role: "teacher" }), "/teacher");
  assert.equal(resolveAuthenticatedDestination({ role: "admin" }), "/admin");

  assert.equal(
    resolveAuthenticatedDestination({ role: "student", must_change_password: true }, "/student"),
    "/change-password",
  );
  assert.equal(
    resolveAuthenticatedDestination({ role: "teacher", must_change_password: false }, "/teacher/students"),
    "/teacher/students",
  );
  assert.equal(
    resolveAuthenticatedDestination({ role: "student", must_change_password: false }, "/admin/users"),
    "/student",
  );
  assert.equal(
    resolveAuthenticatedDestination({ role: "admin", must_change_password: false }, "https://evil.example"),
    "/admin",
  );
});

test("R7: 랜딩, 로그인, 회원가입, 비밀번호 찾기, 공개 네비게이션이 로그인 사용자의 홈 이동을 보장한다", () => {
  const landing = readSource("src/app/(home)/landing.tsx");
  assert.match(landing, /resolveAuthenticatedDestination/);
  assert.match(landing, /connectionFailed/);
  assert.match(landing, /retryConnection/);
  assert.match(landing, /const ready = !isLoading && !user && !connectionFailed;/);

  const loginForm = readSource("src/app/(auth)/login/login-form.tsx");
  assert.match(loginForm, /resolveAuthenticatedDestination/);
  assert.match(loginForm, /if \(isLoading \|\| !user\) return;/);

  const signupForm = readSource("src/app/(auth)/signup/signup-form.tsx");
  assert.match(signupForm, /useAuth/);
  assert.match(signupForm, /resolveAuthenticatedDestination/);

  const forgotForm = readSource("src/app/(auth)/forgot-password/forgot-password-form.tsx");
  assert.match(forgotForm, /useAuth/);
  assert.match(forgotForm, /resolveAuthenticatedDestination/);

  const publicNav = readSource("src/app/(public)/public-nav.tsx");
  assert.match(publicNav, /useAuth/);
  assert.match(publicNav, /resolveAuthenticatedDestination/);
  assert.match(publicNav, /홈으로/);

  const authPage = readSource("src/components/auth/auth-page.tsx");
  assert.match(authPage, /brandHref/);
  assert.match(authPage, /user \? "\/change-password" : "\/"/);
});

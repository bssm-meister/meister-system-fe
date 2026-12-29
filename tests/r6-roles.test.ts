import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

const feRoot = path.resolve(import.meta.dirname, "..");

function readSource(relPath: string): string {
  return readFileSync(path.join(feRoot, relPath), "utf8");
}

test("R6: RolesEditDialog는 수동 delegated_permissions 체크박스를 제거하고 직책 자동 적용 안내를 표시한다", () => {
  const rolesDialog = readSource("src/components/dialogs/roles-edit-dialog.tsx");

  assert.doesNotMatch(rolesDialog, /type="checkbox"/);
  assert.doesNotMatch(rolesDialog, /togglePermission/);
  assert.doesNotMatch(rolesDialog, /delegated_permissions:/);
  assert.match(rolesDialog, /AUTO_HOMEROOM_PERMISSIONS/);
  assert.match(rolesDialog, /정담임·부담임/);
  assert.match(rolesDialog, /자동 적용됩니다/);
  assert.match(rolesDialog, /adminApi\.updateTeacherRole/);
});

test("R6: AccountDetail은 정담임·부담임 교사의 자동 적용 권한을 읽기 전용으로 표시한다", () => {
  const accountDetail = readSource("src/app/admin/users/account-detail.tsx");
  assert.match(accountDetail, /isHomeroomPosition/);
  assert.match(accountDetail, /직책에 따라 자동 적용/);
  assert.doesNotMatch(accountDetail, /delegated_permissions: permissions/);

  const adminEndpoint = readSource("src/lib/api/endpoints/admin.ts");
  assert.match(adminEndpoint, /delegated_permissions\?: DelegatedPermission\[\]/);
});

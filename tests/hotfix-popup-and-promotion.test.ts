import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const feRoot = path.resolve(import.meta.dirname, "..");

function readFe(relPath: string): string {
  return fs.readFileSync(path.join(feRoot, relPath), "utf8");
}

test("알림 버튼은 마이페이지 이동 대신 notifications 팝업을 연다", () => {
  const linkSource = readFe("src/components/shell/notification-link.tsx");
  assert.doesNotMatch(linkSource, /mypage#notifications/);
  assert.match(linkSource, /open\("notifications",\s*\{\s*data:\s*\{\s*role\s*\}\s*\}\)/);

  const registrySource = readFe("src/components/dialogs/registry.ts");
  assert.match(registrySource, /notifications:\s*dynamic\(\(\)\s*=>\s*import\("\.\/notifications-dialog"\)\)/);

  const dialogSource = readFe("src/components/dialogs/notifications-dialog.tsx");
  assert.match(dialogSource, /<NotificationList\s+role=\{data\.role\}\s+showHeader=\{false\}\s+onNavigate=\{close\}/);
});

test("학생 학반번호 수정 다이얼로그와 사용자 상세 버튼이 연결되어 있다", () => {
  const registrySource = readFe("src/components/dialogs/registry.ts");
  assert.match(registrySource, /"student-placement":\s*dynamic\(\(\)\s*=>\s*import\("\.\/student-placement-dialog"\)\)/);

  const detailSource = readFe("src/app/admin/users/account-detail.tsx");
  assert.match(detailSource, /open\("student-placement"/);
  assert.match(detailSource, /학반번호 바꾸기/);

  const adminEndpointSource = readFe("src/lib/api/endpoints/admin.ts");
  assert.match(adminEndpointSource, /updateStudentPlacement:[\s\S]*\/admin\/users\/\$\{userUuid\}\/student-placement/);
});

test("진급 검수 다이얼로그와 반편성 단계가 재편성·학반번호 수정을 지원한다", () => {
  const promoDialogSource = readFe("src/components/dialogs/promotion-detail-dialog.tsx");
  assert.match(promoDialogSource, /next_grade/);
  assert.match(promoDialogSource, /next_class/);
  assert.match(promoDialogSource, /next_number/);

  const changeListSource = readFe("src/app/admin/promotion/change-list.tsx");
  assert.match(changeListSource, /currentStep !== 1 && "hidden"/);
  assert.match(changeListSource, /newGrade:\s*student\.new_grade/);
  assert.match(changeListSource, /newClass:\s*student\.new_class/);
  assert.match(changeListSource, /newNumber:\s*student\.new_number/);
});

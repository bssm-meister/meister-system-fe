import assert from "node:assert/strict";
import { test } from "node:test";
import { readPromotionDraft, savePromotionDraft } from "../src/app/admin/promotion/promotion-draft.ts";
import {
  mergeDraftRows,
  pickEditedRows,
  toConnectedDraftRows,
  type SourceRosterStudent,
} from "../src/lib/api/endpoints/promotions.ts";
import { endSession } from "../src/lib/session-cleanup.ts";

const student = (id: number, seat: Partial<SourceRosterStudent> = {}): SourceRosterStudent => ({
  student_id: id,
  student_uid: null,
  name: `학생${id}`,
  current_grade: 1,
  current_class: 1,
  current_number: id,
  department: null,
  enrollment_status: "ENROLLED",
  ...seat,
});

test("명단을 다시 받아도 입력한 다음 학년도 칸과 직접 추가한 행이 남는다", () => {
  const rows = toConnectedDraftRows([student(1), student(2)]);
  const manual = { ...rows[0], key: "manual-1", student_id: null, name: "전입생" };
  const edited = pickEditedRows([{ ...rows[0], next_class: "3" }, rows[1], manual]);
  assert.deepEqual(edited.map((row) => row.key), ["student-1", "manual-1"]);

  // 그 사이 학생 1의 번호가 바뀌고 학생 3이 들어왔다.
  const merged = mergeDraftRows(
    toConnectedDraftRows([student(1, { current_number: 9 }), student(2), student(3)]),
    edited,
  );
  assert.deepEqual(
    merged.map((row) => [row.key, row.current_number, row.next_class]),
    [
      ["student-1", "9", "3"],
      ["student-2", "2", ""],
      ["student-3", "3", ""],
      ["manual-1", "1", ""],
    ],
  );
});

test("명단에서 빠진 학생의 입력은 다시 나타나지 않는다", () => {
  const edited = toConnectedDraftRows([student(1)]).map((row) => ({ ...row, next_class: "3" }));
  assert.deepEqual(
    mergeDraftRows(toConnectedDraftRows([student(2)]), edited).map((row) => row.key),
    ["student-2"],
  );
});

test("저장하지 않은 반편성 입력은 학년도마다 따로 남고 로그아웃하면 지워진다", () => {
  const rows = toConnectedDraftRows([student(1)]);
  savePromotionDraft(2027, rows);
  assert.equal(readPromotionDraft(2027), rows);
  assert.deepEqual(readPromotionDraft(2026), []);
  endSession();
  assert.deepEqual(readPromotionDraft(2027), []);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  STUDENT_PICKER_PAGE_SIZE,
  filterStudentOptions,
  getClassOptionsForGrade,
  loadStudentPickerServerPage,
  mergeUniqueStudents,
  sliceStudentPage,
  type PickerStudentOption,
} from "../src/app/teacher/students/students.ts";
import type { TeacherStudentRow, TeacherStudentsQuery } from "../src/lib/api/endpoints/teacher.ts";

function makeRow(index: number): TeacherStudentRow {
  const grade = ((index - 1) % 3) + 1;
  const classNo = (((index - 1) / 3) | 0) % 4 + 1;
  const number = (((index - 1) / 12) | 0) + 1;
  return {
    student_id: index,
    name: `학생${index}`,
    grade,
    class_no: classNo,
    number,
    total_score: 100 + index,
    cert_status: "달성",
    pending_submissions: 0,
    net_demerit: 0,
    volunteer_hours: 20,
  };
}

test("서버 페이징으로 75명 학생을 30명씩 누락·중복 없이 추가 로드한다", async () => {
  const allRows = Array.from({ length: 75 }, (_, i) => makeRow(i + 1));
  const queries: Array<TeacherStudentsQuery | undefined> = [];

  const mockFetcher = async (query?: TeacherStudentsQuery) => {
    queries.push(query);
    const page = query?.page ?? 1;
    const size = query?.size ?? STUDENT_PICKER_PAGE_SIZE;
    const start = (page - 1) * size;
    const slice = allRows.slice(start, start + size);
    return {
      data: slice,
      message: "ok",
      status: 200,
      code: "SUCCESS",
      metadata: {
        page,
        size,
        total_elements: allRows.length,
        total_pages: 3,
        has_next: start + size < allRows.length,
        has_prev: page > 1,
      },
    };
  };

  let collected: PickerStudentOption[] = [];
  for (let page = 1; page <= 3; page += 1) {
    const res = await loadStudentPickerServerPage({
      year: 2026,
      grade: 2,
      classNo: 1,
      query: "학생",
      page,
      fetcher: mockFetcher,
    });
    collected = mergeUniqueStudents(collected, res.items);
    assert.equal(res.hasMore, page < 3);
    assert.equal(res.total, 75);
  }

  assert.equal(collected.length, 75);
  assert.equal(new Set(collected.map((s) => s.student_id)).size, 75);
  assert.deepEqual(queries[0], {
    year: 2026,
    scope: "all",
    grade: 2,
    class_no: 1,
    search: "학생",
    page: 1,
    size: 30,
  });
});

test("중복된 student_id가 응답에 섞여도 mergeUniqueStudents가 중복을 제거한다", () => {
  const page1: PickerStudentOption[] = [
    { student_id: 1, name: "김일", code: "1101", grade: 1, class_no: 1 },
    { student_id: 2, name: "이이", code: "1102", grade: 1, class_no: 1 },
  ];
  const page2: PickerStudentOption[] = [
    { student_id: 2, name: "이이", code: "1102", grade: 1, class_no: 1 },
    { student_id: 3, name: "박삼", code: "1103", grade: 1, class_no: 1 },
  ];

  const merged = mergeUniqueStudents(page1, page2);
  assert.deepEqual(
    merged.map((s) => s.student_id),
    [1, 2, 3],
  );
});

test("directory 폴백에서도 학년·반 필터와 30명 단위 추가 로드가 동작한다", () => {
  const students: PickerStudentOption[] = Array.from({ length: 75 }, (_, i) => {
    const row = makeRow(i + 1);
    return {
      student_id: row.student_id,
      name: row.name,
      code: `${row.grade}${row.class_no}${String(row.number).padStart(2, "0")}`,
      grade: row.grade,
      class_no: row.class_no,
    };
  });

  const grade2Only = filterStudentOptions(students, { grade: 2, classNo: null });
  assert.equal(grade2Only.length, 25);
  assert.ok(grade2Only.every((s) => s.grade === 2));

  const grade2Class1 = filterStudentOptions(students, { grade: 2, classNo: 1 });
  assert.ok(grade2Class1.length > 0);
  assert.ok(grade2Class1.every((s) => s.grade === 2 && s.class_no === 1));

  assert.deepEqual(getClassOptionsForGrade(students, 2), [1, 2, 3, 4]);

  const page1 = sliceStudentPage(students, 1, 30);
  assert.equal(page1.items.length, 30);
  assert.equal(page1.hasMore, true);

  const page2 = sliceStudentPage(students, 2, 30);
  assert.equal(page2.items.length, 60);
  assert.equal(page2.hasMore, true);

  const page3 = sliceStudentPage(students, 3, 30);
  assert.equal(page3.items.length, 75);
  assert.equal(page3.hasMore, false);
});

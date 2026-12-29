import assert from "node:assert/strict";
import { test } from "node:test";
import {
  classLabelOf,
  filterStudentOptions,
  formatStudentCode,
  getClassOptionsForGrade,
  groupByClass,
} from "../src/app/teacher/students/students.ts";

/** 세 학년 × 네 반에 고루 나뉜 75명. 순벌점은 0, 6, 12, 18, 24점이 되풀이된다. */
const students = Array.from({ length: 75 }, (_, index) => {
  const grade = (index % 3) + 1;
  const class_no = (Math.floor(index / 3) % 4) + 1;
  const number = Math.floor(index / 12) + 1;
  return {
    student_id: index + 1,
    name: `학생${index + 1}`,
    code: formatStudentCode(grade, class_no, number),
    grade,
    class_no,
    net_demerit: (index % 5) * 6,
  };
});

test("조건이 없으면 전교생을 빠짐없이 보여 준다", () => {
  assert.equal(filterStudentOptions(students, {}).length, 75);
  assert.equal(
    filterStudentOptions(students, { grade: null, classNo: null, minDemerit: 0, query: " " }).length,
    75,
  );
});

test("학년과 반으로 좁힌다", () => {
  const grade2 = filterStudentOptions(students, { grade: 2 });
  assert.equal(grade2.length, 25);
  assert.ok(grade2.every((student) => student.grade === 2));

  const grade2Class1 = filterStudentOptions(students, { grade: 2, classNo: 1 });
  assert.ok(grade2Class1.length > 0);
  assert.ok(grade2Class1.every((student) => student.grade === 2 && student.class_no === 1));

  assert.deepEqual(getClassOptionsForGrade(students, 2), [1, 2, 3, 4]);
});

test("순벌점이 기준 이상인 학생만 남기고, 다른 조건과 함께 쓸 수 있다", () => {
  const over10 = filterStudentOptions(students, { minDemerit: 10 });
  assert.equal(over10.length, 45);
  assert.ok(over10.every((student) => student.net_demerit >= 10));

  const both = filterStudentOptions(students, { grade: 1, minDemerit: 20 });
  assert.ok(both.length > 0);
  assert.ok(both.every((student) => student.grade === 1 && student.net_demerit >= 20));
});

test("이름과 학번으로 좁힌다", () => {
  assert.deepEqual(
    filterStudentOptions(students, { query: "학생75" }).map((student) => student.student_id),
    [75],
  );
  assert.deepEqual(
    filterStudentOptions(students, { query: "2101" }).map((student) => student.code),
    ["2101"],
  );
});

test("고른 순서와 관계없이 학번 순으로 반끼리 묶는다", () => {
  const picked = [
    { student_id: 4, name: "라", code: "3102" },
    { student_id: 2, name: "나", code: "2110" },
    { student_id: 1, name: "가", code: "2102" },
    { student_id: 3, name: "다", code: "2201" },
  ];
  assert.deepEqual(
    groupByClass(picked).map(({ label, students: members }) => [
      label,
      members.map((student) => student.name),
    ]),
    [
      ["2학년 1반", ["가", "나"]],
      ["2학년 2반", ["다"]],
      ["3학년 1반", ["라"]],
    ],
  );
  assert.equal(groupByClass(students).flatMap((group) => group.students).length, 75);
});

test("학번에서 반을 읽지 못하면 그렇다고 알린다", () => {
  assert.equal(classLabelOf("2104"), "2학년 1반");
  assert.equal(classLabelOf("전학"), "반 정보 없음");
});

"use client";

import { useState } from "react";
import { useAuth } from "@/lib/api";
import { cn } from "@/lib/cn";
import { getClassOptionsForGrade } from "./students";

type ClassMember = { grade: number; class_no: number };

const classKey = ({ grade, class_no }: ClassMember) => `${grade}-${class_no}`;

export const filterSelectClass =
  "min-h-10 pl-gutter-sm pr-gutter-xl rounded-md border border-outline-variant/60 bg-surface-container-lowest font-label text-label-md text-on-surface";

/** 학년·반으로 학생 목록을 좁힌다. 담임은 자기 반을 고른 채로 시작한다. */
export function useClassFilter(students: ClassMember[]) {
  const { user } = useAuth();
  const [value, setValue] = useState(() =>
    user?.grade && user.class_no
      ? classKey({ grade: user.grade, class_no: user.class_no })
      : "",
  );
  const options = [...new Set(students.map(classKey))].sort((a, b) =>
    a.localeCompare(b, "ko", { numeric: true }),
  );
  // 다른 학년도에는 그 반이 없을 수 있다.
  const active = options.includes(value) ? value : "";

  return {
    value: active,
    options,
    setValue,
    matches: (student: ClassMember | undefined) =>
      !active || (student !== undefined && classKey(student) === active),
  };
}

export function ClassSelect({
  filter,
  className,
}: {
  filter: ReturnType<typeof useClassFilter>;
  className?: string;
}) {
  return (
    <select
      aria-label="학년과 반"
      value={filter.value}
      onChange={(event) => filter.setValue(event.target.value)}
      className={cn(filterSelectClass, className)}
    >
      <option value="">전교생</option>
      {filter.options.map((option) => {
        const [grade, classNo] = option.split("-");
        return (
          <option key={option} value={option}>
            {grade}학년 {classNo}반
          </option>
        );
      })}
    </select>
  );
}

/** 학년과 반을 독립적으로 고르는 필터. 반을 '전체 반'으로 두면 해당 학년 전체를 조회한다. */
export function useGradeClassFilter(students: ClassMember[]) {
  const { user } = useAuth();
  const [grade, setGradeState] = useState<number | null>(() => user?.grade ?? null);
  const [classNo, setClassNoState] = useState<number | null>(() =>
    user?.grade && user?.class_no ? user.class_no : null,
  );

  const gradeOptions = [...new Set(students.map((student) => student.grade))].sort((a, b) => a - b);
  const activeGrade =
    grade !== null && (gradeOptions.length === 0 || gradeOptions.includes(grade)) ? grade : null;

  const classOptions = getClassOptionsForGrade(students, activeGrade);
  const activeClassNo =
    classNo !== null && (classOptions.length === 0 || classOptions.includes(classNo))
      ? classNo
      : null;

  function setGrade(nextGrade: number | null) {
    setGradeState(nextGrade);
    setClassNoState((prevClassNo) => {
      if (prevClassNo === null) return null;
      if (nextGrade === null) return null;
      const nextClasses = getClassOptionsForGrade(students, nextGrade);
      return nextClasses.includes(prevClassNo) ? prevClassNo : null;
    });
  }

  return {
    grade: activeGrade,
    classNo: activeClassNo,
    value: `${activeGrade ?? ""}-${activeClassNo ?? ""}`,
    gradeOptions: gradeOptions.length > 0 ? gradeOptions : [1, 2, 3],
    classOptions,
    setGrade,
    setClassNo: setClassNoState,
    matches: (student: ClassMember | undefined) => {
      if (!student) return activeGrade === null && activeClassNo === null;
      if (activeGrade !== null && student.grade !== activeGrade) return false;
      if (activeClassNo !== null && student.class_no !== activeClassNo) return false;
      return true;
    },
  };
}

export function GradeClassFilter({
  filter,
  className,
}: {
  filter: ReturnType<typeof useGradeClassFilter>;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-gutter-sm", className)}>
      <select
        aria-label="학년"
        value={filter.grade ?? ""}
        onChange={(event) =>
          filter.setGrade(event.target.value ? Number(event.target.value) : null)
        }
        className={cn(filterSelectClass, "max-lg:flex-1")}
      >
        <option value="">전체 학년</option>
        {filter.gradeOptions.map((g) => (
          <option key={g} value={g}>
            {g}학년
          </option>
        ))}
      </select>
      <select
        aria-label="반"
        value={filter.classNo ?? ""}
        onChange={(event) =>
          filter.setClassNo(event.target.value ? Number(event.target.value) : null)
        }
        className={cn(filterSelectClass, "max-lg:flex-1")}
      >
        <option value="">전체 반</option>
        {filter.classOptions.map((c) => (
          <option key={c} value={c}>
            {c}반
          </option>
        ))}
      </select>
    </div>
  );
}

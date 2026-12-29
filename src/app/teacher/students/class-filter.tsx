"use client";

import { useState } from "react";
import { useAuth } from "@/lib/api";
import { cn } from "@/lib/cn";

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

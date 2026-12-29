"use client";

import { useId, useState } from "react";
import { ErrorNotice } from "@/components/ui/error-notice";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";
import type { StudentOption } from "./students";
import type { StudentDirectory } from "./use-student-directory";

/** 한 번에 보이는 검색 결과 수. 나머지는 몇 명인지 알리고 검색으로 좁히게 한다. */
const RESULT_LIMIT = 30;

type StudentPickerProps = {
  directory: StudentDirectory;
  selected: StudentOption[];
  onChange: (students: StudentOption[]) => void;
};

/** 전교생 가운데 이름이나 학번으로 찾아 여러 명을 고르는 입력 */
export function StudentPicker({ directory, selected, onChange }: StudentPickerProps) {
  const id = useId();
  const [query, setQuery] = useState("");

  const keyword = query.trim().toLowerCase();
  const matches = directory.students.filter(
    (student) =>
      !keyword ||
      student.name.toLowerCase().includes(keyword) ||
      student.code.includes(keyword) ||
      `${student.grade}-${student.class_no}`.includes(keyword),
  );
  const shown = matches.slice(0, RESULT_LIMIT);
  const isSelected = (student: StudentOption) =>
    selected.some((item) => item.student_id === student.student_id);

  function toggle({ student_id, name, code }: StudentOption) {
    onChange(
      isSelected({ student_id, name, code })
        ? selected.filter((item) => item.student_id !== student_id)
        : [...selected, { student_id, name, code }],
    );
  }

  return (
    <div role="group" aria-labelledby={`${id}-label`} className="flex flex-col gap-gutter-xs">
      <span
        id={`${id}-label`}
        aria-live="polite"
        className="font-label text-label-md text-on-surface tabular-nums"
      >
        대상 학생 {selected.length > 0 ? `${selected.length}명` : "(필수)"}
      </span>
      {selected.length > 0 ? (
        <div className="flex flex-wrap items-center gap-gutter-xs max-h-32 overflow-y-auto">
          {selected.map((student) => (
            <button
              key={student.student_id}
              type="button"
              aria-label={`${student.name} ${student.code} 선택 해제`}
              onClick={() => toggle(student)}
              className="inline-flex items-center gap-gutter-xs px-gutter-sm min-h-9 rounded-full bg-primary-soft text-primary font-label text-label-md tabular-nums whitespace-nowrap hover:bg-primary/15 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
            >
              {student.name} {student.code}
              <Icon name="close" className="text-[14px]" />
            </button>
          ))}
        </div>
      ) : null}
      {directory.error ? (
        <ErrorNotice onRetry={directory.reload}>{directory.error}</ErrorNotice>
      ) : null}
      <div className="relative">
        <Icon
          name="search"
          className="text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
        />
        <input
          type="search"
          aria-label="대상 학생 검색"
          placeholder="이름 또는 학번 검색"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            // Enter가 바깥 폼을 제출하지 않게 한다. 한 명만 남았으면 그 학생을 고른다.
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
            event.preventDefault();
            if (matches.length === 1 && !isSelected(matches[0])) toggle(matches[0]);
          }}
          className="w-full min-h-10 pl-10 pr-gutter-sm py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </div>
      <div className="max-h-44 overflow-y-auto rounded-md border border-outline-variant/50 bg-surface-container-lowest divide-y divide-outline-variant/30">
        {directory.isLoading ? (
          <p className="px-gutter-sm py-gutter-sm font-body text-body-sm text-on-surface-variant">
            학생 명단을 불러오는 중...
          </p>
        ) : shown.length === 0 ? (
          <p className="px-gutter-sm py-gutter-sm font-body text-body-sm text-on-surface-variant">
            {directory.error
              ? "명단을 다시 불러오면 학생을 고를 수 있습니다."
              : keyword
                ? "검색한 이름이나 학번의 학생이 없습니다."
                : "이 학년도에 등록된 학생이 없습니다."}
          </p>
        ) : (
          shown.map((student) => {
            const active = isSelected(student);
            return (
              <button
                key={student.student_id}
                type="button"
                aria-pressed={active}
                onClick={() => toggle(student)}
                className={cn(
                  "w-full px-gutter-sm min-h-10 flex items-center justify-between gap-gutter-sm text-left font-body text-body-sm transition-colors duration-state-change",
                  "focus-visible:outline-2 focus-visible:-outline-offset-2 outline-primary",
                  active
                    ? "bg-primary-soft/60 text-primary"
                    : "text-on-surface hover:bg-surface-container-low",
                )}
              >
                <span className="truncate tabular-nums">
                  {student.name} {student.code}
                </span>
                <Icon name={active ? "check" : "add"} className="text-[16px] text-primary shrink-0" />
              </button>
            );
          })
        )}
      </div>
      {matches.length > shown.length || directory.truncated ? (
        <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
          {directory.truncated
            ? "학생이 많아 일부만 불러왔습니다. 보이지 않는 학생은 관리자에게 문의해 주세요."
            : `${matches.length - shown.length}명이 더 있습니다. 이름이나 학번으로 찾아 주세요.`}
        </p>
      ) : null}
    </div>
  );
}

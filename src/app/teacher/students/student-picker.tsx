"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ErrorNotice } from "@/components/ui/error-notice";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";
import { filterSelectClass, GradeClassFilter, useGradeClassFilter } from "./class-filter";
import { filterStudentOptions, groupByClass, type StudentOption } from "./students";
import type { StudentDirectory } from "./use-student-directory";

const checkboxClass = "rounded-xs border-outline-variant text-primary focus:ring-primary";

type StudentPickerProps = {
  directory: StudentDirectory;
  selected: StudentOption[];
  onChange: (students: StudentOption[]) => void;
  /** 순벌점으로도 목록을 좁힐 수 있게 한다. */
  withDemeritFilter?: boolean;
};

/** 전교생 목록을 학년과 반 등으로 좁혀 가며 체크해서 고르는 입력. 고른 학생은 위에 모두 보인다. */
export function StudentPicker({
  directory,
  selected,
  onChange,
  withDemeritFilter = false,
}: StudentPickerProps) {
  const id = useId();
  const titleRef = useRef<HTMLSpanElement>(null);
  const allRef = useRef<HTMLInputElement>(null);
  const listEndRef = useRef<HTMLSpanElement>(null);
  const { listRef, holdPosition } = useSteadyList(selected);
  const classFilter = useGradeClassFilter(directory.students);
  const [minDemerit, setMinDemerit] = useState(0);
  const [query, setQuery] = useState("");

  const shown = filterStudentOptions(directory.students, {
    grades: classFilter.grades,
    classNos: classFilter.classNos,
    minDemerit,
    query,
  });
  const selectedIds = new Set(selected.map((student) => student.student_id));
  const shownSelected = shown.filter((student) => selectedIds.has(student.student_id)).length;
  const allShownSelected = shown.length > 0 && shownSelected === shown.length;

  useLayoutEffect(() => {
    if (allRef.current) allRef.current.indeterminate = shownSelected > 0 && !allShownSelected;
  });

  function setChecked(students: StudentOption[], checked: boolean) {
    const ids = new Set(students.map((student) => student.student_id));
    const others = selected.filter((student) => !ids.has(student.student_id));
    onChange(
      checked
        ? [...others, ...students.map(({ student_id, name, code }) => ({ student_id, name, code }))]
        : others,
    );
  }

  /** 누른 단추가 사라지므로 초점을 제목으로 옮긴다. */
  function removeSelected(students: StudentOption[]) {
    setChecked(students, false);
    titleRef.current?.focus({ preventScroll: true });
  }

  function clearFilters() {
    classFilter.clearGrades();
    classFilter.clearClassNos();
    setMinDemerit(0);
    setQuery("");
  }

  /** Enter가 바깥 폼을 제출하지 않게 한다. 이름으로 한 명만 남았으면 그 학생을 고른다. */
  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    if (!(event.target instanceof HTMLInputElement)) return;
    event.preventDefault();
    if (event.target.type === "search" && shown.length === 1) setChecked(shown, true);
  }

  return (
    <div
      role="group"
      aria-labelledby={`${id}-title`}
      onKeyDown={handleKeyDown}
      className="relative min-w-0 flex flex-col gap-gutter-sm"
    >
      <div className="flex items-center justify-between gap-gutter-sm min-h-10">
        <span
          ref={titleRef}
          id={`${id}-title`}
          tabIndex={-1}
          aria-live="polite"
          className="font-label text-label-lg text-on-surface tabular-nums focus:outline-hidden"
        >
          대상 학생 {selected.length > 0 ? `${selected.length}명` : "(필수)"}
        </span>
        {selected.length > 0 ? (
          <Button
            variant="text"
            size="compact"
            label="md"
            onClick={() => removeSelected(selected)}
          >
            모두 해제
          </Button>
        ) : null}
      </div>

      {selected.length > 0 ? (
        <ul aria-label="선택한 학생" className="flex flex-wrap gap-x-gutter-md gap-y-gutter-xs">
          {groupByClass(selected).map(({ label, students }) => (
            <li key={label} className="flex flex-wrap items-center gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface-variant whitespace-nowrap">
                {label}
              </span>
              {students.map((student) => (
                <button
                  key={student.student_id}
                  type="button"
                  aria-label={`${student.name} ${student.code} 선택 해제`}
                  onClick={() => removeSelected([student])}
                  className="inline-flex items-center gap-0.5 min-h-8 pl-gutter-sm pr-1.5 rounded-full bg-primary-soft text-primary font-label text-label-md tabular-nums hover:bg-primary/15 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {student.name}
                  {students.some((other) => other !== student && other.name === student.name)
                    ? ` ${student.code}`
                    : null}
                  <Icon name="close" className="text-[14px]" />
                </button>
              ))}
            </li>
          ))}
        </ul>
      ) : (
        <p className="min-h-8 flex items-center font-body text-body-sm text-on-surface-variant">
          아래 목록에서 학생을 체크하세요.
        </p>
      )}

      {directory.error ? (
        <ErrorNotice onRetry={directory.reload}>{directory.error}</ErrorNotice>
      ) : null}

      <div className="flex flex-wrap items-center gap-gutter-sm">
        <GradeClassFilter filter={classFilter} className="max-lg:w-full" />
        {withDemeritFilter ? (
          <select
            aria-label="순벌점"
            value={minDemerit}
            onChange={(event) => setMinDemerit(Number(event.target.value))}
            className={cn(filterSelectClass, "max-lg:flex-1")}
          >
            <option value={0}>순벌점 전체</option>
            <option value={10}>순벌점 10점 이상</option>
            <option value={20}>순벌점 20점 이상</option>
          </select>
        ) : null}
        <input
          type="search"
          aria-label="이름 또는 학번"
          placeholder="이름 또는 학번"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="flex-1 min-w-32 min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </div>

      <div
        ref={listRef}
        className="rounded-md border border-outline-variant/60 overflow-hidden bg-surface-container-lowest"
      >
        {shown.length > 0 ? (
          <>
            <label className="flex items-center gap-gutter-sm min-h-11 px-gutter-sm border-b border-outline-variant/60 bg-surface-container-low font-label text-label-lg text-on-surface tabular-nums cursor-pointer">
              <input
                ref={allRef}
                type="checkbox"
                checked={allShownSelected}
                onChange={() => setChecked(shown, !allShownSelected)}
                className={checkboxClass}
              />
              아래 {shown.length}명 모두 선택
            </label>
            <button
              type="button"
              onClick={() => listEndRef.current?.focus()}
              className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:right-2 focus:-mt-10 focus:px-gutter-md focus:py-gutter-xs focus:rounded-sm focus:bg-primary focus:text-on-primary font-label text-label-md"
            >
              학생 목록 건너뛰기
            </button>
            <div className="max-h-80 overflow-y-auto pb-gutter-xs">
              {groupByClass(shown).map(({ label, students }) => (
                <div key={label} role="group" aria-label={label}>
                  <p
                    aria-hidden
                    className="px-gutter-sm pt-gutter-sm font-label text-label-md text-on-surface-variant"
                  >
                    {label}
                  </p>
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))]">
                    {students.map((student) => {
                      const checked = selectedIds.has(student.student_id);
                      return (
                        <label
                          key={student.student_id}
                          className={cn(
                            "flex items-center gap-gutter-sm min-h-11 px-gutter-sm font-body text-body-md text-on-surface cursor-pointer",
                            checked ? "bg-primary-soft/60" : "hover:bg-surface-container-low",
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              holdPosition();
                              setChecked([student], !checked);
                            }}
                            className={checkboxClass}
                          />
                          <span className="min-w-0 wrap-anywhere">
                            {student.name}{" "}
                            <span className="text-body-sm text-on-surface-variant tabular-nums">
                              {student.code}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="min-h-24 p-gutter-md flex flex-col items-center justify-center gap-gutter-xs font-body text-body-md text-on-surface-variant text-center">
            {directory.isLoading ? (
              <p>학생 명단을 불러오는 중...</p>
            ) : directory.students.length > 0 ? (
              <>
                <p>조건에 맞는 학생이 없습니다.</p>
                <Button variant="text" size="compact" label="md" onClick={clearFilters}>
                  조건 지우기
                </Button>
              </>
            ) : (
              <p>
                {directory.error
                  ? "명단을 다시 불러오면 학생을 고를 수 있습니다."
                  : "이 학년도에 등록된 학생이 없습니다."}
              </p>
            )}
          </div>
        )}
      </div>
      <span ref={listEndRef} tabIndex={-1} className="sr-only">
        학생 목록 끝
      </span>
    </div>
  );
}

/**
 * 고른 학생이 위에 한 줄 늘 때마다 목록이 밀리면 다음 학생을 잘못 누르게 된다.
 * 늘어난 만큼 화면을 내려, 누르던 목록이 제자리에 있게 한다.
 */
function useSteadyList(selected: StudentOption[]) {
  const listRef = useRef<HTMLDivElement>(null);
  const topBefore = useRef<number | null>(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    const before = topBefore.current;
    topBefore.current = null;
    if (!list || before === null) return;
    const moved = list.getBoundingClientRect().top - before;
    if (moved !== 0) scrollAreaOf(list)?.scrollBy({ top: moved, behavior: "instant" });
  }, [selected]);

  function holdPosition() {
    topBefore.current = listRef.current?.getBoundingClientRect().top ?? null;
  }

  return { listRef, holdPosition };
}

/** 이 요소를 담아 스크롤되는 곳. 다이얼로그 안이면 다이얼로그, 아니면 화면 전체 */
function scrollAreaOf(element: Element): Element | null {
  for (let node = element.parentElement; node && node !== document.body; node = node.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(node).overflowY)) return node;
  }
  return document.scrollingElement;
}

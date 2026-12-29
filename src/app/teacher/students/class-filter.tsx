"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/api";
import { Icon } from "@/components/ui/icon";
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

function formatMultiLabel(selected: number[], unit: string, allLabel: string): string {
  if (selected.length === 0) return allLabel;
  if (selected.length <= 2) return selected.map((v) => `${v}${unit}`).join("·");
  return `${selected[0]}${unit} 외 ${selected.length - 1}`;
}

function MultiSelectDropdown({
  label,
  allLabel,
  unit,
  options,
  selected,
  onToggle,
  onClear,
  className,
}: {
  label: string;
  allLabel: string;
  unit: string;
  options: number[];
  selected: number[];
  onToggle: (value: number) => void;
  onClear: () => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          filterSelectClass,
          "w-full inline-flex items-center justify-between gap-gutter-xs pr-gutter-sm text-left",
          selected.length > 0 && "border-primary/40 bg-primary-soft text-primary",
        )}
      >
        <span className="truncate">{formatMultiLabel(selected, unit, allLabel)}</span>
        <Icon name={open ? "expand_less" : "expand_more"} className="text-[18px] shrink-0" />
      </button>
      {open ? (
        <div
          role="group"
          aria-label={`${label} 다중 선택`}
          className="absolute left-0 top-full mt-1 z-30 min-w-[140px] rounded-md border border-outline-variant/60 bg-surface-container-lowest p-1.5 shadow-lg flex flex-col gap-0.5"
        >
          <button
            type="button"
            onClick={onClear}
            className={cn(
              "w-full px-2.5 py-1.5 rounded text-left font-label text-label-md transition-colors",
              selected.length === 0
                ? "bg-primary-soft text-primary font-semibold"
                : "text-on-surface-variant hover:bg-surface-container",
            )}
          >
            {allLabel}
          </button>
          {options.map((opt) => {
            const checked = selected.includes(opt);
            return (
              <label
                key={opt}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded cursor-pointer font-label text-label-md text-on-surface hover:bg-surface-container"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggle(opt)}
                  className="h-4 w-4 rounded border-outline-variant text-primary focus:ring-primary"
                />
                <span>
                  {opt}
                  {unit}
                </span>
              </label>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

/** 학년과 반을 독립적·다중 선택으로 고르는 필터. 비워 두면 전체를 조회한다. */
export function useGradeClassFilter(students: ClassMember[]) {
  const { user } = useAuth();
  const [grades, setGradesState] = useState<number[]>(() =>
    user?.grade ? [user.grade] : [],
  );
  const [classNos, setClassNosState] = useState<number[]>(() =>
    user?.grade && user?.class_no ? [user.class_no] : [],
  );

  const gradeOptions = [...new Set(students.map((student) => student.grade))].sort((a, b) => a - b);
  const activeGrades = grades
    .filter((g) => gradeOptions.length === 0 || gradeOptions.includes(g))
    .sort((a, b) => a - b);

  const classOptions = (
    activeGrades.length === 0
      ? getClassOptionsForGrade(students, null)
      : [
          ...new Set(
            activeGrades.flatMap((g) => getClassOptionsForGrade(students, g)),
          ),
        ].sort((a, b) => a - b)
  );
  const activeClassNos = classNos
    .filter((c) => classOptions.length === 0 || classOptions.includes(c))
    .sort((a, b) => a - b);

  function toggleGrade(target: number) {
    setGradesState((prev) =>
      prev.includes(target) ? prev.filter((g) => g !== target) : [...prev, target].sort((a, b) => a - b),
    );
  }

  function clearGrades() {
    setGradesState([]);
  }

  function toggleClassNo(target: number) {
    setClassNosState((prev) =>
      prev.includes(target) ? prev.filter((c) => c !== target) : [...prev, target].sort((a, b) => a - b),
    );
  }

  function clearClassNos() {
    setClassNosState([]);
  }

  return {
    grades: activeGrades,
    classNos: activeClassNos,
    value: `${activeGrades.join(",")}-${activeClassNos.join(",")}`,
    gradeOptions: gradeOptions.length > 0 ? gradeOptions : [1, 2, 3],
    classOptions,
    toggleGrade,
    clearGrades,
    toggleClassNo,
    clearClassNos,
    matches: (student: ClassMember | undefined) => {
      if (!student) return activeGrades.length === 0 && activeClassNos.length === 0;
      if (activeGrades.length > 0 && !activeGrades.includes(student.grade)) return false;
      if (activeClassNos.length > 0 && !activeClassNos.includes(student.class_no)) return false;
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
      <MultiSelectDropdown
        label="학년"
        allLabel="전체 학년"
        unit="학년"
        options={filter.gradeOptions}
        selected={filter.grades}
        onToggle={filter.toggleGrade}
        onClear={filter.clearGrades}
        className="max-lg:flex-1"
      />
      <MultiSelectDropdown
        label="반"
        allLabel="전체 반"
        unit="반"
        options={filter.classOptions}
        selected={filter.classNos}
        onToggle={filter.toggleClassNo}
        onClear={filter.clearClassNos}
        className="max-lg:flex-1"
      />
    </div>
  );
}

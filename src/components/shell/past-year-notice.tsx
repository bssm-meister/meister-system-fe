"use client";

import { Button } from "@/components/ui/button";
import { useAcademicYear } from "@/lib/api/academic-year-context";
import type { Role } from "@/lib/roles";

/** 지난 학년도를 고른 채 올해 일을 하지 않도록 모든 화면 위쪽에 알린다. */
export function PastYearNotice({ role }: { role: Role }) {
  const { year, currentYear, isPastYear, setYear } = useAcademicYear();
  if (!isPastYear || currentYear === null) return null;
  return (
    <div
      role="status"
      className="bg-warning-container text-on-warning-container px-mobile-margin lg:px-gutter-lg py-gutter-xs flex flex-wrap items-center justify-between gap-x-gutter-md font-body text-body-sm tabular-nums"
    >
      <p className="py-gutter-xs text-pretty">
        지난 {year}학년도를 보고 있습니다.
        {role === "student" ? "" : ` 생활규정과 평가 항목도 ${year}학년도 것으로 나옵니다.`}
      </p>
      <Button variant="secondary" size="sm" label="md" onClick={() => setYear(currentYear)}>
        {currentYear}학년도로 바꾸기
      </Button>
    </div>
  );
}

/** 규정이나 항목을 고르는 칸 옆에 붙여, 저장하기 전에 학년도를 다시 보게 한다. */
export function PastYearHint({ what }: { what: string }) {
  const { year, currentYear, isPastYear } = useAcademicYear();
  if (!isPastYear) return null;
  return (
    <p className="rounded-md bg-warning-container text-on-warning-container px-gutter-md py-gutter-sm font-body text-body-sm tabular-nums text-pretty">
      지난 {year}학년도의 {what}입니다. 올해 기록이면 화면 위에서 {currentYear}학년도로 바꾼 뒤
      입력하세요.
    </p>
  );
}

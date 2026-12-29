"use client";

import { Icon } from "@/components/ui/icon";
import { useAcademicYear } from "@/lib/api/academic-year-context";

/** 모든 화면이 함께 쓰는 학년도를 고른다. 고를 해가 하나뿐이면 글자로만 보인다. */
export function YearSelect() {
  const { year, setYear, years } = useAcademicYear();
  const boxClass =
    "relative inline-flex items-center gap-gutter-xs min-h-10 pl-gutter-sm rounded-full bg-surface-container-lowest border border-outline-variant/50 font-label text-label-md text-on-surface tabular-nums whitespace-nowrap";

  if (years.length <= 1) {
    return (
      <span className={`${boxClass} pr-gutter-md`}>
        <Icon name="calendar_today" className="text-[16px] text-primary" />
        {year}학년도
      </span>
    );
  }

  return (
    <label className={`${boxClass} focus-within:ring-2 focus-within:ring-primary`}>
      <Icon name="calendar_today" className="text-[16px] text-primary" />
      <select
        value={year}
        onChange={(event) => setYear(Number(event.target.value))}
        aria-label="학년도 선택"
        className="min-h-10 bg-transparent border-0 py-0 pl-0 pr-8 rounded-full font-label text-label-md text-on-surface focus:ring-0 cursor-pointer"
      >
        {years.map((item) => (
          <option key={item} value={item}>
            {item}학년도
          </option>
        ))}
      </select>
    </label>
  );
}

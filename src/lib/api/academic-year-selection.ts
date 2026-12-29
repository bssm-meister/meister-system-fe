import type { YearView } from "./types.ts";

/** 서버에서 학년도를 받지 못했을 때 쓴다. 학년도는 3월에 시작하므로 1~2월은 지난해로 본다. */
export function fallbackSchoolYear(): number {
  const [year, month] = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
  })
    .format(new Date())
    .split("-")
    .map(Number);
  return month < 3 ? year - 1 : year;
}

export function resolveAcademicYearSelection(
  items: YearView[],
  stored: number | null,
  role?: string | null,
  schoolYear: number = fallbackSchoolYear(),
): { visibleItems: YearView[]; selectedYear: number } {
  const sorted = [...items].sort((a, b) => b.year - a.year);
  const nonGrace = sorted.filter((item) => item.status !== "GRACE_PERIOD");
  const visibleItems = role === "student" && nonGrace.length > 0 ? nonGrace : sorted;
  const available = visibleItems.map((item) => item.year);

  const active =
    visibleItems.find((item) => item.status === "ACTIVE") ??
    visibleItems.find((item) => item.is_activated);

  if (stored && available.includes(stored)) {
    return { visibleItems, selectedYear: stored };
  }

  const selectedYear =
    active?.year ??
    (available.length === 0 || available.includes(schoolYear) ? schoolYear : available[0]);
  return { visibleItems, selectedYear };
}

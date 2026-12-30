import type { YearView } from "./types.ts";

/** 서버에서 학년도를 받지 못했을 때 쓴다. 학년도는 3월에 시작하므로 1~2월은 지난해로 본다. */
export function fallbackSchoolYear(date: Date = new Date()): number {
  const [year, month] = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
  })
    .format(date)
    .split("-")
    .map(Number);
  return month < 3 ? year - 1 : year;
}

/**
 * 따로 고르지 않았을 때 보일 올해 학년도. 운영 중인 해가 있으면 그 해이고, 알 수 없으면 날짜로 정한다.
 * items는 최근 학년도부터 있어야 한다.
 */
export function pickCurrentYear(
  items: YearView[],
  schoolYear: number = fallbackSchoolYear(),
): number {
  const active =
    items.find((item) => item.status === "ACTIVE") ?? items.find((item) => item.is_activated);
  if (active) return active.year;
  return items.length === 0 || items.some((item) => item.year === schoolYear)
    ? schoolYear
    : items[0].year;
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

  if (stored && visibleItems.some((item) => item.year === stored)) {
    return { visibleItems, selectedYear: stored };
  }
  return { visibleItems, selectedYear: pickCurrentYear(visibleItems, schoolYear) };
}

const YEAR_STORAGE_PREFIX = "meister_selected_year:";

/** 이 사람이 이 탭에서 고른 학년도 */
export function readStoredYear(userId: string): number | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(`${YEAR_STORAGE_PREFIX}${userId}`);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isInteger(parsed) && parsed >= 1000 && parsed <= 9998 ? parsed : null;
  } catch {
    return null;
  }
}

export function writeStoredYear(userId: string, year: number) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(`${YEAR_STORAGE_PREFIX}${userId}`, String(year));
  } catch {
    // 저장소를 쓸 수 없으면 새로 고칠 때 운영 중인 학년도로 돌아간다.
  }
}

/** 이 탭에서 고른 학년도를 누가 골랐든 모두 지운다. */
export function clearStoredYears() {
  if (typeof window === "undefined") return;
  try {
    const { sessionStorage } = window;
    const keys = Array.from({ length: sessionStorage.length }, (_, index) =>
      sessionStorage.key(index),
    );
    for (const key of keys) {
      if (key?.startsWith(YEAR_STORAGE_PREFIX)) sessionStorage.removeItem(key);
    }
  } catch {
    // 저장소를 쓸 수 없으면 지울 값도 없다.
  }
}

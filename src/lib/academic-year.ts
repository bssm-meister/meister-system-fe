import type { YearView } from "./api/types";

const YEAR_STORAGE_KEY = "meister_selected_year";

const isYear = (value: unknown): value is number =>
  Number.isInteger(value) && Number(value) >= 1000 && Number(value) <= 9998;

/** 이 사람이 이 탭에서 고른 학년도. 다른 사람이 고른 값이면 null이다. */
export function readSelectedYear(userId: string): number | null {
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(YEAR_STORAGE_KEY) ?? "null");
    return saved?.user === userId && isYear(saved.year) ? saved.year : null;
  } catch {
    return null;
  }
}

export function writeSelectedYear(userId: string, year: number) {
  try {
    window.sessionStorage.setItem(YEAR_STORAGE_KEY, JSON.stringify({ user: userId, year }));
  } catch {
    // 저장소를 쓸 수 없으면 새로 고칠 때 운영 중인 학년도로 돌아간다.
  }
}

export function clearSelectedYear() {
  try {
    window.sessionStorage.removeItem(YEAR_STORAGE_KEY);
  } catch {
    // 저장소를 쓸 수 없으면 지울 값도 없다.
  }
}

/** 학년도는 3월에 시작하므로 1~2월은 지난해로 본다. */
export function schoolYearOf(date: Date): number {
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
export function pickCurrentYear(items: YearView[], schoolYear: number): number {
  const active =
    items.find((item) => item.status === "ACTIVE") ?? items.find((item) => item.is_activated);
  if (active) return active.year;
  return items.length === 0 || items.some((item) => item.year === schoolYear)
    ? schoolYear
    : items[0].year;
}

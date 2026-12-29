/**
 * 날짜/숫자 입력 정규화 및 KST 기준 오늘 날짜 유틸리티.
 */

/**
 * 유니코드 마이너스(`U+2212 −`), en-dash(`U+2013 –`), em-dash(`U+2014 —`)를 ASCII `-`로 치환한다.
 */
export function normalizeMinus(value: string): string {
  return value.replace(/[\u2212\u2013\u2014]/g, "-");
}

/**
 * 쉼표·공백·유니코드 마이너스가 섞인 숫자 입력을 안전하게 `number`로 변환한다.
 * 파싱할 수 없으면 `Number.NaN`을 반환한다.
 */
export function parseNormalizedNumber(value: string | number): number {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : Number.NaN;
  }
  const normalized = normalizeMinus(value).replace(/,/g, "").trim();
  if (!normalized) return Number.NaN;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

/**
 * Asia/Seoul(KST) 기준 오늘 날짜를 `YYYY-MM-DD` 형식으로 반환한다.
 */
export function todayKstIso(): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = formatter.formatToParts(new Date());
  const year = parts.find((p) => p.type === "year")?.value ?? "";
  const month = parts.find((p) => p.type === "month")?.value ?? "";
  const day = parts.find((p) => p.type === "day")?.value ?? "";
  return `${year}-${month}-${day}`;
}

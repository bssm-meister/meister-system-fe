import type { BadgeTone } from "@/components/ui/badge";

export function submissionStatusTone(statusCode: number, status?: string): BadgeTone {
  switch (statusCode) {
    case 1:
      return "pending";
    case 2:
      return "info";
    case 3:
    case 7:
    case 8:
      return "success";
    case 4:
      return "error";
    case 5:
      return "warning";
    case 6:
      return "appeal";
    default: {
      if (status?.includes("반려")) return "error";
      if (status?.includes("보완") || status?.includes("재제출")) return "warning";
      if (status?.includes("이의")) return "appeal";
      if (status?.includes("인정") || status?.includes("심의") || status?.includes("수여")) {
        return "success";
      }
      if (status?.includes("검토")) return "info";
      return "pending";
    }
  }
}

/**
 * 제출 한 건의 상태를 화면에 적는 말. 서버의 '제출완료'와 '검토중'은 둘 다 아직 판정하지 않았다는 뜻인데
 * 이름만으로는 차이를 알기 어렵고, '검토중'은 1년치 인증 상태에도 쓰여 헷갈린다.
 */
export function submissionStatusText(statusCode: number, status: string): string {
  if (statusCode === 1) return "심사 대기";
  if (statusCode === 2) return "심사 중";
  return status;
}

/** 한 학년도의 인증 상태를 화면에 적는 말. 제출 한 건의 '심사 중'과 구별한다. */
export function certStatusText(status: string): string {
  return status === "검토중" || status === "심사진행중" ? "판정 전" : status;
}

const kstFormat = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** 시간대가 붙은 시각은 한국 시간으로 바꾼다. 날짜만 있거나 시간대가 없으면 적힌 그대로 읽는다. */
function toKst(value: string): string {
  if (!/T.*(?:Z|[+-]\d{2}:?\d{2})$/i.test(value)) return value;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : kstFormat.format(date);
}

export function formatKstDate(value: string | null | undefined): string {
  if (!value) return "—";
  const datePart = toKst(value).slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
    return datePart.replaceAll("-", ".");
  }
  return value;
}

export function formatKstDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const match = toKst(value).match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (match) {
    return `${match[1]}.${match[2]}.${match[3]} ${match[4]}:${match[5]}`;
  }
  return formatKstDate(value);
}

export function formatScore(value: number | null | undefined, suffix = "점"): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  const formatted = Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/\.?0+$/, "");
  return `${formatted}${suffix}`;
}

export function formatHours(value: number | null | undefined): string {
  return formatScore(value, "시간");
}

export function certStatusTone(status: string): BadgeTone {
  if (status === "달성" || status === "인증 가능") return "success";
  return certStatusText(status) === "판정 전" ? "info" : "warning";
}

export function areaBarClass(index: number): string {
  return index % 2 === 0 ? "bg-primary" : "bg-serenity";
}

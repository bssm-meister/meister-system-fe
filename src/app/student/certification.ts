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

export function formatKstDate(value: string | null | undefined): string {
  if (!value) return "—";
  const datePart = value.slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
    return datePart.replaceAll("-", ".");
  }
  return value;
}

export function formatKstDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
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

export function areaBarClass(index: number): string {
  return index % 2 === 0 ? "bg-primary" : "bg-serenity";
}

import type { BadgeTone } from "@/components/ui/badge";
import type { VolunteerPlanView, VolunteerRecordView } from "@/lib/api/endpoints/volunteer";
import { formatHours, formatKstDate } from "@/lib/certification";

const statusLabels: Record<string, { label: string; tone: BadgeTone }> = {
  SUBMITTED: { label: "승인 대기", tone: "warning" },
  PENDING: { label: "승인 대기", tone: "warning" },
  APPROVED: { label: "승인", tone: "success" },
  REJECTED: { label: "반려", tone: "error" },
  CANCELLED: { label: "취소", tone: "neutral" },
};

export function volunteerStatus(status: string) {
  return statusLabels[status] ?? { label: "확인 필요", tone: "neutral" as const };
}

export function isPending(status: string): boolean {
  return status === "SUBMITTED" || status === "PENDING";
}

/** 학생이 직접 신청하지 않은 기록이 어디서 왔는지. 직접 신청했거나 알 수 없으면 null */
export function recordSource(record: VolunteerRecordView): string | null {
  switch (record.source) {
    case "TEACHER":
      return "선생님이 등록";
    case "EXCEL_1365":
      return "1365에서 가져옴";
    case "EXCEL_NEIS":
      return "나이스에서 가져옴";
    default:
      return null;
  }
}

export function recordId(record: VolunteerRecordView): number {
  return record.volunteer_id ?? record.record_id ?? 0;
}

function toHours(value: number | null | undefined): number | null {
  return value === null || value === undefined ? null : Number(value);
}

export function appliedHours(record: VolunteerRecordView): number | null {
  return toHours(record.applied_hours ?? record.requested_hours);
}

/** 인정된 시간. 신청한 시간과 다르면 함께 적는다. */
export function recordHoursLabel(record: VolunteerRecordView): string {
  const applied = appliedHours(record);
  const approved = toHours(record.approved_hours);
  if (approved === null) return formatHours(applied);
  return applied !== null && applied !== approved
    ? `${formatHours(approved)} (신청 ${formatHours(applied)})`
    : formatHours(approved);
}

export function recordPlace(record: VolunteerRecordView): string {
  const place =
    record.location_type === "OUTSCHOOL"
      ? "교외"
      : record.location_type === "INSCHOOL"
        ? "교내"
        : null;
  return [place, record.organization].filter(Boolean).join(" · ");
}

export function planHours(plan: VolunteerPlanView): number | null {
  return toHours(plan.estimated_hours ?? plan.planned_hours);
}

export function planPeriod(plan: VolunteerPlanView): string {
  const start = formatKstDate(plan.start_date);
  const end = formatKstDate(plan.end_date);
  return start === end ? start : `${start} ~ ${end}`;
}

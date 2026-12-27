import type { StudentSubmissionRow } from "@/lib/api/endpoints/student";
import { formatKstDate, formatScore, submissionStatusTone } from "@/app/student/certification";
import type { BadgeTone } from "@/components/ui/badge";

export type StudentActivityRow = {
  id: number;
  title: string;
  amount: string;
  caption: string;
  status: string;
  tone: BadgeTone;
};

export function mapSubmissionActivities(rows: StudentSubmissionRow[]): StudentActivityRow[] {
  return rows.map((row) => ({
    id: row.submission_id,
    title: row.item_name ?? `증빙 #${row.submission_id}`,
    amount: row.score != null ? formatScore(row.score) : "",
    caption: `${row.area_name} · ${formatKstDate(row.created_at)}`,
    status: row.status,
    tone: submissionStatusTone(row.status_code, row.status),
  }));
}

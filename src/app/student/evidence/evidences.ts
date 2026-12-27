import type { BadgeTone } from "@/components/ui/badge";
import type { StudentSubmissionRow } from "@/lib/api/endpoints/student";
import { submissionStatusTone } from "../certification";

export type EvidenceListItem = StudentSubmissionRow;

export function getEvidenceStepCount(statusCode: number): number {
  switch (statusCode) {
    case 1:
    case 2:
    case 4:
    case 5:
      return 1;
    case 3:
    case 6:
      return 2;
    case 7:
      return 3;
    case 8:
      return 4;
    default:
      return 1;
  }
}

export function getEvidenceTone(item: EvidenceListItem): BadgeTone {
  return submissionStatusTone(item.status_code, item.status);
}

export function canDeleteEvidence(statusCode: number): boolean {
  return statusCode === 1 || statusCode === 2;
}

export function canResubmitEvidence(statusCode: number): boolean {
  return statusCode === 4 || statusCode === 5;
}

export function canAppealEvidence(statusCode: number): boolean {
  return statusCode === 3 || statusCode === 4;
}

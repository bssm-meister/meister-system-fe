import type { SubmissionListRow } from "@/lib/api/endpoints/submissions";

export type SubmissionItem = SubmissionListRow;

export function isPendingSubmission(statusCode: number): boolean {
  return statusCode === 1 || statusCode === 2;
}

export function isAppealSubmission(statusCode: number): boolean {
  return statusCode === 6;
}

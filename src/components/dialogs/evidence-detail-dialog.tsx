"use client";

import { submissionStatusText, submissionStatusTone } from "@/lib/certification";
import { EvidenceDetailBody } from "@/app/student/evidence/evidence-detail";
import { evidenceTitle } from "@/app/student/evidence/evidences";
import { useSubmissionDetail } from "@/app/student/evidence/use-submissions";
import { DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { Badge } from "@/components/ui/badge";
import type { StudentSubmissionRow } from "@/lib/api/endpoints/student";

export type EvidenceDetailData = { evidence: StudentSubmissionRow };

export default function EvidenceDetailDialog() {
  const data = useDialogData<EvidenceDetailData | null>(null);
  return data ? <EvidenceDetail evidence={data.evidence} /> : null;
}

function EvidenceDetail({ evidence }: EvidenceDetailData) {
  const load = useSubmissionDetail(evidence.submission_id);
  const status = load.data?.status ?? evidence.status;
  const statusCode = load.data?.status_code ?? evidence.status_code;

  return (
    <DialogFrame labelledBy="sub-detail-title" className="max-w-[560px] max-md:pb-5!">
      <DialogHeader titleId="sub-detail-title" title={evidenceTitle(evidence, load.data)} />
      <Badge tone={submissionStatusTone(statusCode, status)} className="self-start">
        {submissionStatusText(statusCode, status)}
      </Badge>
      <EvidenceDetailBody evidence={evidence} load={load} />
    </DialogFrame>
  );
}

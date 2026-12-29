"use client";

import { useState } from "react";
import { useMaxScores } from "@/app/teacher/evidence/scores";
import {
  emptyReviewDraft,
  SubmissionReview,
  type ReviewDraft,
} from "@/app/teacher/evidence/submission-review";
import { submissionTitle, type SubmissionItem } from "@/app/teacher/evidence/submissions";
import { DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";

export type EvidenceReviewData = {
  submission: SubmissionItem;
  /** 심사를 마쳤을 때 연 화면에 알릴 말을 넘긴다. */
  onDone: (message: string) => void;
};

export default function EvidenceReviewDialog() {
  const data = useDialogData<EvidenceReviewData | null>(null);
  return data ? <ReviewDialog {...data} /> : null;
}

function ReviewDialog({ submission, onDone }: EvidenceReviewData) {
  const { close } = useDialog();
  const maxScores = useMaxScores();
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<ReviewDraft>(emptyReviewDraft);

  return (
    <DialogFrame
      labelledBy="evidence-review-title"
      describedBy="evidence-review-desc"
      busy={busy}
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="evidence-review-title"
        title={submissionTitle(submission)}
        descriptionId="evidence-review-desc"
        description={[submission.student_name, submission.student_number].filter(Boolean).join(" ")}
      />
      <div>
        <SubmissionReview
          submission={submission}
          maxScores={maxScores}
          draft={draft}
          onDraftChange={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
          onBusyChange={setBusy}
          onDone={(message) => {
            onDone(message);
            close();
          }}
        />
      </div>
    </DialogFrame>
  );
}

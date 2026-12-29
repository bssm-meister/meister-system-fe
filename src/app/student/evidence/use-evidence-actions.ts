import type { DeleteConfirmData } from "@/components/dialogs/delete-confirm-dialog";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { isTransientError, submissionsApi } from "@/lib/api";
import type { StudentSubmissionRow } from "@/lib/api/endpoints/student";
import { notifyDataChanged } from "@/lib/data-events";
import { evidenceTitle } from "./evidences";

/** 낸 증빙에 할 수 있는 일. 모두 다이얼로그에서 진행한다. */
export function useEvidenceActions() {
  const { open } = useDialog();

  return {
    showDetail: (evidence: StudentSubmissionRow) =>
      open("evidence-detail", { data: { evidence } }),
    resubmit: (evidence: StudentSubmissionRow) =>
      open("evidence-resubmit", { data: { submissionId: evidence.submission_id } }),
    appeal: (evidence: StudentSubmissionRow) =>
      open("appeal-create", { data: { submissionId: evidence.submission_id } }),
    remove: (evidence: StudentSubmissionRow) => {
      const title = evidenceTitle(evidence);
      const data: DeleteConfirmData = {
        title: "제출한 증빙을 삭제할까요?",
        target: title,
        description: `‘${title}’ 제출을 삭제합니다. 다시 심사를 받으려면 새로 제출해야 합니다.`,
      };
      open("delete-confirm", {
        data,
        onSubmit: async () => {
          try {
            await submissionsApi.remove(evidence.submission_id, evidence.version);
          } catch (err) {
            // 그 사이 심사가 끝났거나 이미 지워졌으면 뒤의 목록도 최신으로 바꾼다.
            if (!isTransientError(err)) notifyDataChanged("submissions");
            throw err;
          }
          notifyDataChanged("submissions");
        },
      });
    },
  };
}

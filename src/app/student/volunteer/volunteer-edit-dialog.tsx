"use client";

import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { Button } from "@/components/ui/button";
import type { VolunteerPlanView, VolunteerRecordView } from "@/lib/api/endpoints/volunteer";

export type VolunteerEditTarget =
  | { kind: "record"; record: VolunteerRecordView }
  | { kind: "plan"; plan: VolunteerPlanView };

type VolunteerEditDialogProps = { target: VolunteerEditTarget; onClose: () => void };

/** 학생 직접 봉사 신청·수정 기능은 1365 및 NEIS 연계 전환으로 비활성화되었다. */
export function VolunteerEditDialog({ target, onClose }: VolunteerEditDialogProps) {
  const title = target.kind === "record" ? target.record.title : target.plan.title;
  return (
    <DialogFrame labelledBy="vol-edit-title" onClose={onClose} className="max-w-[480px]">
      <DialogHeader
        titleId="vol-edit-title"
        title="학생 직접 수정 비활성화"
        description={`‘${title}’ 내역은 1365 및 NEIS 연계로 관리됩니다.`}
      />
      <p className="font-body text-body-md text-on-surface-variant text-pretty">
        봉사활동은 1365 및 나이스(NEIS)에서 연계·반영되므로 학생이 직접 신청하거나 수정할 수
        없습니다. 내역 확인이나 정정이 필요하면 담당 선생님께 문의해 주세요.
      </p>
      <DialogFooter>
        <Button size="md" pill closesDialog>
          닫기
        </Button>
      </DialogFooter>
    </DialogFrame>
  );
}

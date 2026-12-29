"use client";

import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";

export type VolunteerApplyDialogData = { mode?: "record" | "plan" };

/** 학생 직접 봉사 신청은 1365 및 NEIS 연계 전환으로 제거되었다. */
export default function VolunteerApplyDialog() {
  useDialogData<VolunteerApplyDialogData>({});

  return (
    <DialogFrame
      labelledBy="vol-apply-title"
      describedBy="vol-apply-desc"
      className="max-w-[480px]"
    >
      <DialogHeader
        titleId="vol-apply-title"
        title="봉사활동 자동 연계 안내"
        descriptionId="vol-apply-desc"
        description="봉사활동은 1365·NEIS 연계로 자동 반영됩니다"
      />
      <p className="font-body text-body-md text-on-surface-variant text-pretty">
        학생이 별도로 봉사활동 사전 계획서나 확인서를 직접 제출하지 않아도 1365 및 나이스(NEIS)
        연계 내역이 자동으로 반영됩니다. 예상 누적 시간과 인증 점수 변화는 봉사시간 화면의 모의
        계산기에서 확인할 수 있습니다.
      </p>
      <DialogFooter>
        <Button variant="primary" size="md" pill closesDialog>
          확인
        </Button>
      </DialogFooter>
    </DialogFrame>
  );
}

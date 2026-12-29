"use client";

import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { Button } from "@/components/ui/button";

type SubmittedDialogProps = { title: string; description: string };

/** 제출이 끝났음을 알리는 다이얼로그. 제출 폼이 있던 자리에 바꿔 보인다. */
export function SubmittedDialog({ title, description }: SubmittedDialogProps) {
  return (
    <DialogFrame
      labelledBy="submitted-title"
      describedBy="submitted-desc"
      className="max-w-[440px]"
    >
      <DialogHeader
        titleId="submitted-title"
        title={title}
        descriptionId="submitted-desc"
        description={description}
        icon="check_circle"
        tone="success"
        closable={false}
      />
      <DialogFooter>
        <Button size="md" pill closesDialog>
          확인
        </Button>
      </DialogFooter>
    </DialogFrame>
  );
}

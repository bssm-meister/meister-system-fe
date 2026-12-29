"use client";

import { useState } from "react";
import { SubmittedDialog } from "@/components/dialogs/submitted-dialog";
import { PointsGrantFields, usePointsGrant } from "@/app/teacher/points/grant-fields";
import type { StudentOption } from "@/app/teacher/students/students";
import { useStudentDirectory } from "@/app/teacher/students/use-student-directory";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

export type PointsGrantData = {
  /** 미리 골라 둘 학생 */
  students?: StudentOption[];
};

export default function PointsGrantDialog() {
  const { students = [] } = useDialogData<PointsGrantData>({});
  const directory = useStudentDirectory();
  const [doneMessage, setDoneMessage] = useState<string | null>(null);
  const grant = usePointsGrant(students, setDoneMessage);

  if (doneMessage) {
    return <SubmittedDialog title="상벌점을 부여했습니다" description={doneMessage} />;
  }

  return (
    <DialogFrame
      labelledBy="points-grant-title"
      describedBy="points-grant-desc"
      busy={grant.isSubmitting}
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="points-grant-title"
        title="상벌점 부여"
        descriptionId="points-grant-desc"
        description="생활규정 항목을 고르면 정해진 점수가 부여됩니다."
      />
      <form
        aria-busy={grant.isSubmitting}
        onSubmit={(event) => void grant.submit(event)}
        className="flex flex-col gap-gutter-md"
      >
        <PointsGrantFields grant={grant} directory={directory} />
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button
            size="md"
            pill
            type="submit"
            disabled={grant.isSubmitting || grant.students.length === 0 || !grant.rule}
            className="gap-gutter-sm"
          >
            <Icon name="check_circle" className="text-[18px]" />
            {grant.submitLabel}
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

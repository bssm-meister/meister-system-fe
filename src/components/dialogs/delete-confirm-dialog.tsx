"use client";

import { Button } from "@/components/ui/button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";

/** 지울 기록을 한 줄로 적은 말 */
export type DeleteConfirmData = { target: string };

export default function DeleteConfirmDialog() {
  const { target } = useDialogData<DeleteConfirmData>({ target: "김민준 2107 · 점호 불참 −3점" });

  return (
    <DialogFrame
      labelledBy="points-delete-title"
      describedBy="points-delete-desc"
      role="alertdialog"
      className="max-w-[440px]"
    >
      <DialogHeader
        titleId="points-delete-title"
        title="이 기록을 삭제할까요?"
        icon="warning"
        tone="error"
      />
      <DialogForm className="flex flex-col gap-gutter-md">
        <p
          id="points-delete-desc"
          className="font-body text-body-md text-on-surface-variant text-pretty tabular-nums"
        >
          {target}이 지워지고 합산 점수가 다시 계산됩니다.
        </p>
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between">
            <label htmlFor="delete-reason" className="font-label text-label-md text-on-surface">
              삭제 사유 (필수)
            </label>
            <span className="font-label text-label-sm text-error">필수 입력</span>
          </div>
          <textarea
            id="delete-reason"
            required
            rows={2}
            className="w-full px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
            placeholder="예: 중복 등록된 기록 삭제"
          />
        </div>
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="destructive" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="delete" className="text-[18px]" />
            삭제
          </Button>
        </DialogFooter>
      </DialogForm>
    </DialogFrame>
  );
}

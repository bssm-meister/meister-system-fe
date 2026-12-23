import { Button } from "@/components/ui/button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";

export default function PermanentDeleteDialog() {
  return (
    <DialogFrame
      labelledBy="perm-del-title"
      describedBy="perm-del-desc"
      role="alertdialog"
      className="max-w-[480px]"
    >
      <DialogHeader titleId="perm-del-title" title="영구 삭제할까요?" icon="warning" tone="error" />
      <DialogForm className="flex flex-col gap-gutter-md">
        <p
          id="perm-del-desc"
          className="font-body text-body-md text-on-surface-variant text-pretty tabular-nums"
        >
          삭제된 계정 12개가 완전히 지워지고 복구할 수 없습니다.
        </p>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="perm-del-input" className="font-label text-label-md text-on-surface">
            확인 문구 입력
          </label>
          <input
            id="perm-del-input"
            type="text"
            defaultValue="영구 삭제"
            className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-error/70 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-error focus:ring-2 focus:ring-error/20"
          />
          <p className="font-label text-label-md text-on-surface-variant">
            확인하려면 영구 삭제 를 입력하세요
          </p>
        </div>
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="destructive" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="delete_forever" className="text-[18px]" />
            영구 삭제
          </Button>
        </DialogFooter>
      </DialogForm>
    </DialogFrame>
  );
}

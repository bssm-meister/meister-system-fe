import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";

export default function PermanentDeleteDialog() {
  return (
    <DialogFrame
      labelledBy="perm-del-title"
      describedBy="perm-del-desc"
      role="alertdialog"
      className="max-w-[480px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <div className="w-10 h-10 rounded-full bg-error-container text-on-error-container flex items-center justify-center shrink-0">
            <Icon name="warning" className="text-[20px] text-error" />
          </div>
          <h1
            id="perm-del-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            영구 삭제할까요?
          </h1>
        </div>
        <DialogCloseButton
          aria-label="닫기"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full text-on-surface-variant hover:bg-surface-container-highest transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary shrink-0"
        >
          <Icon name="close" className="text-[20px]" />
        </DialogCloseButton>
      </header>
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
        <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="destructive" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="delete_forever" className="text-[18px]" />
            영구 삭제
          </Button>
        </footer>
      </DialogForm>
    </DialogFrame>
  );
}

import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";

export default function PasswordChangeDialog() {
  return (
    <DialogFrame
      labelledBy="pw-change-title"
      describedBy="pw-change-desc"
      className="max-w-[560px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="pw-change-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            비밀번호 변경
          </h1>
          <p
            id="pw-change-desc"
            className="font-body text-body-md text-on-surface-variant text-pretty"
          >
            계정 보안을 위해 주기적으로 비밀번호를 변경해 주세요
          </p>
        </div>
        <DialogCloseButton
          aria-label="닫기"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full text-on-surface-variant hover:bg-surface-container-highest transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary shrink-0"
        >
          <Icon name="close" className="text-[20px]" />
        </DialogCloseButton>
      </header>
      <DialogForm className="flex flex-col gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="cur-pw" className="font-label text-label-md text-on-surface">
            현재 비밀번호
          </label>
          <input
            id="cur-pw"
            type="password"
            defaultValue="••••••••••••"
            className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="new-pw" className="font-label text-label-md text-on-surface">
            새 비밀번호
          </label>
          <input
            id="new-pw"
            type="password"
            defaultValue="••••••••••••"
            className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          <p className="font-label text-label-md text-on-surface-variant">
            영문 대소문자·숫자·특수문자를 섞어 8자 이상
          </p>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="confirm-pw" className="font-label text-label-md text-on-surface">
            새 비밀번호 확인
          </label>
          <input
            id="confirm-pw"
            type="password"
            defaultValue="••••••••••••"
            className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="lock_reset" className="text-[18px]" />
            변경
          </Button>
        </footer>
      </DialogForm>
    </DialogFrame>
  );
}

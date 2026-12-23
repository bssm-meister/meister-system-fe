import { Button } from "@/components/ui/button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";

export default function PasswordChangeDialog() {
  return (
    <DialogFrame
      labelledBy="pw-change-title"
      describedBy="pw-change-desc"
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="pw-change-title"
        title="비밀번호 변경"
        descriptionId="pw-change-desc"
        description="계정 보안을 위해 주기적으로 비밀번호를 변경해 주세요"
      />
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
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="lock_reset" className="text-[18px]" />
            변경
          </Button>
        </DialogFooter>
      </DialogForm>
    </DialogFrame>
  );
}

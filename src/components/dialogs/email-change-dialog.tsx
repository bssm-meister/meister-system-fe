import { Button } from "@/components/ui/button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";
import { OtpInput } from "@/components/ui/otp-input";

export default function EmailChangeDialog() {
  return (
    <DialogFrame
      labelledBy="email-change-title"
      describedBy="email-change-desc"
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="email-change-title"
        title="이메일 변경"
        descriptionId="email-change-desc"
        description="새 이메일 주소로 6자리 인증번호를 받아 변경합니다"
      />
      <DialogForm className="flex flex-col gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="new-email" className="font-label text-label-md text-on-surface">
            새 이메일
          </label>
          <div className="flex items-center gap-gutter-sm">
            <input
              id="new-email"
              type="email"
              defaultValue="26_1304@bssm.hs.kr"
              className="flex-1 min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            <button
              type="button"
              className="inline-flex items-center justify-center px-gutter-md min-h-11 rounded-md bg-primary-soft text-on-primary-soft font-label hover:bg-serenity/30 transition-colors duration-state-change whitespace-nowrap shrink-0"
            >
              <span className="font-label text-label-lg">인증번호 받기</span>
            </button>
          </div>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-on-surface">인증번호 6자리</span>
            <button
              type="button"
              disabled
              className="font-label text-label-md text-on-surface-variant opacity-60 cursor-not-allowed tabular-nums"
            >
              재전송 00:42
            </button>
          </div>
          <OtpInput defaultValue="482915" />
        </div>
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="check_circle" className="text-[18px]" />
            변경
          </Button>
        </DialogFooter>
      </DialogForm>
    </DialogFrame>
  );
}

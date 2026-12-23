import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";
import { OtpInput } from "@/components/ui/otp-input";

export default function EmailOtpDialog() {
  return (
    <DialogFrame
      labelledBy="otp-dialog-title"
      describedBy="otp-dialog-desc"
      className="max-w-[560px] md:gap-gutter-lg"
    >
      <DialogHeader
        titleId="otp-dialog-title"
        title="이메일 인증"
        descriptionId="otp-dialog-desc"
        description="26_13***@bssm.hs.kr로 보낸 6자리 코드를 입력하세요."
      />
      <DialogForm id="otp-form" className="flex flex-col gap-gutter-md">
        <fieldset className="flex flex-col gap-gutter-md">
          <legend className="sr-only">이메일 인증번호 6자리 입력</legend>
          <OtpInput defaultValue="482915" large />
          <div className="flex items-center justify-between gap-gutter-md">
            <button
              type="button"
              disabled
              className="inline-flex items-center gap-gutter-xs text-on-surface-variant opacity-50 cursor-not-allowed whitespace-nowrap"
            >
              <Icon name="refresh" className="text-[16px]" />
              <span className="font-label text-label-md tabular-nums">재전송 00:42</span>
            </button>
            <span className="font-label text-label-md text-on-surface-variant tabular-nums">
              남은 시도 4 / 5
            </span>
          </div>
        </fieldset>
        <DialogFooter>
          <DialogCloseButton className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-9 rounded-full text-primary font-label hover:bg-primary-soft transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary whitespace-nowrap">
            <span className="font-label text-label-lg">취소</span>
          </DialogCloseButton>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="check_circle" className="text-[18px]" />
            확인
          </Button>
        </DialogFooter>
      </DialogForm>
    </DialogFrame>
  );
}

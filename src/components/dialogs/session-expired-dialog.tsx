import { Button } from "@/components/ui/button";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";

export default function SessionExpiredDialog() {
  return (
    <DialogFrame
      labelledBy="session-expired-title"
      describedBy="session-expired-desc"
      role="alertdialog"
      className="max-w-[440px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-center gap-gutter-sm">
        <div className="w-10 h-10 rounded-full bg-warning-container text-on-warning-container flex items-center justify-center shrink-0">
          <Icon name="schedule" className="text-[20px]" />
        </div>
        <h1
          id="session-expired-title"
          className="font-headline text-headline-md text-on-surface text-balance"
        >
          다시 로그인해 주세요
        </h1>
      </header>
      <p
        id="session-expired-desc"
        className="font-body text-body-md text-on-surface-variant text-pretty"
      >
        오래 사용하지 않아 로그인이 끝났습니다.
      </p>
      <footer className="flex items-center justify-end pt-gutter-xs">
        <Button variant="primary" size="md" pill className="gap-gutter-sm">
          <Icon name="login" className="text-[18px]" />
          다시 로그인
        </Button>
      </footer>
    </DialogFrame>
  );
}

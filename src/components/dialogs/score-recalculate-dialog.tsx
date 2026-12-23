import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";

export default function ScoreRecalculateDialog() {
  return (
    <DialogFrame
      labelledBy="recalc-title"
      describedBy="recalc-desc"
      role="alertdialog"
      className="max-w-[480px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <div className="w-10 h-10 rounded-full bg-warning-container text-on-warning-container flex items-center justify-center shrink-0">
            <Icon name="warning" className="text-[20px] text-warning" />
          </div>
          <h1
            id="recalc-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            전교생 점수를 다시 계산할까요?
          </h1>
        </div>
        <DialogCloseButton
          aria-label="닫기"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full text-on-surface-variant hover:bg-surface-container-highest transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary shrink-0"
        >
          <Icon name="close" className="text-[20px]" />
        </DialogCloseButton>
      </header>
      <p
        id="recalc-desc"
        className="font-body text-body-md text-on-surface-variant text-pretty tabular-nums"
      >
        현재 기준표(2026학년도)로 612명의 점수를 다시 계산합니다. 몇 분 걸릴 수 있습니다.
      </p>
      <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
        <Button variant="text" size="compact" pill closesDialog>
          취소
        </Button>
        <Button variant="primary" size="md" pill closesDialog className="gap-gutter-sm">
          <Icon name="calculate" className="text-[18px]" />
          재계산 시작
        </Button>
      </footer>
    </DialogFrame>
  );
}

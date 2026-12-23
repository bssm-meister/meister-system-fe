import { Button } from "@/components/ui/button";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";

export default function ScoreRecalculateDialog() {
  return (
    <DialogFrame
      labelledBy="recalc-title"
      describedBy="recalc-desc"
      role="alertdialog"
      className="max-w-[480px]"
    >
      <DialogHeader
        titleId="recalc-title"
        title="전교생 점수를 다시 계산할까요?"
        icon="warning"
        tone="warning"
      />
      <p
        id="recalc-desc"
        className="font-body text-body-md text-on-surface-variant text-pretty tabular-nums"
      >
        현재 기준표(2026학년도)로 612명의 점수를 다시 계산합니다. 몇 분 걸릴 수 있습니다.
      </p>
      <DialogFooter>
        <Button variant="text" size="compact" pill closesDialog>
          취소
        </Button>
        <Button variant="primary" size="md" pill closesDialog className="gap-gutter-sm">
          <Icon name="calculate" className="text-[18px]" />
          재계산 시작
        </Button>
      </DialogFooter>
    </DialogFrame>
  );
}

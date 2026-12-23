import { Button } from "@/components/ui/button";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

const items: Array<{ caption: string; title: string; className: string; className2?: string }> = [
  { caption: "검사한 파일", title: "8,420", className: "text-on-surface" },
  {
    caption: "고아 파일",
    title: "37",
    className: "text-on-surface",
    className2: "pl-gutter-sm border-l border-outline-variant/40",
  },
  {
    caption: "확보한 용량",
    title: "412MB",
    className: "text-success",
    className2: "pl-gutter-sm border-l border-outline-variant/40",
  },
];

export default function OrphanCleanupDialog() {
  return (
    <DialogFrame
      labelledBy="orphan-result-title"
      describedBy="orphan-result-desc"
      className="max-w-[480px]"
    >
      <DialogHeader
        titleId="orphan-result-title"
        title="정리 완료"
        descriptionId="orphan-result-desc"
        description="2026.12.23 22:10 · 관리자 실행"
        icon="check_circle"
        tone="success"
      />
      <div className="grid grid-cols-3 gap-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant/40 p-gutter-md">
        {items.map((item) => (
          <div key={item.caption} className={cn("flex flex-col gap-gutter-xs", item.className2)}>
            <span className="font-label text-label-md text-on-surface-variant">{item.caption}</span>
            <span className={cn("font-title text-title-lg tabular-nums", item.className)}>
              {item.title}
            </span>
          </div>
        ))}
      </div>
      <DialogFooter>
        <Button variant="primary" size="md" pill closesDialog className="gap-gutter-sm">
          <Icon name="check" className="text-[18px]" />
          확인
        </Button>
      </DialogFooter>
    </DialogFrame>
  );
}

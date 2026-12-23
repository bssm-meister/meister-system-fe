import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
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
      className="max-w-[480px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <div className="w-10 h-10 rounded-full bg-success-container text-on-success-container flex items-center justify-center shrink-0">
            <Icon name="check_circle" className="text-[20px] text-success" />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <h1
              id="orphan-result-title"
              className="font-headline text-headline-md text-on-surface text-balance"
            >
              정리 완료
            </h1>
            <p
              id="orphan-result-desc"
              className="font-body text-body-md text-on-surface-variant text-pretty tabular-nums"
            >
              2026.12.23 22:10 · 관리자 실행
            </p>
          </div>
        </div>
        <DialogCloseButton
          aria-label="닫기"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full text-on-surface-variant hover:bg-surface-container-highest transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary shrink-0"
        >
          <Icon name="close" className="text-[20px]" />
        </DialogCloseButton>
      </header>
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
      <footer className="flex items-center justify-end pt-gutter-xs">
        <Button variant="primary" size="md" pill closesDialog className="gap-gutter-sm">
          <Icon name="check" className="text-[18px]" />
          확인
        </Button>
      </footer>
    </DialogFrame>
  );
}

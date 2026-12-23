import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn } from "@/lib/cn";

const items = [
  { caption: "성명", label: "김민준", className: "text-on-surface" },
  { caption: "종합 점수", label: "714 / 900", className: "text-primary tabular-nums" },
  { caption: "등급", label: "S등급 · 인증 수여", className: "text-success" },
];

export default function CertificatePrintDialog() {
  return (
    <DialogFrame
      labelledBy="cert-print-title"
      describedBy="cert-print-desc"
      className="max-w-[720px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="cert-print-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            인증서 인쇄
          </h1>
          <p
            id="cert-print-desc"
            className="font-body text-body-md text-on-surface-variant text-pretty"
          >
            발급 기준과 포함 항목을 선택해 인증서를 인쇄합니다
          </p>
        </div>
        <DialogCloseButton
          aria-label="닫기"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full text-on-surface-variant hover:bg-surface-container-highest transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary shrink-0"
        >
          <Icon name="close" className="text-[20px]" />
        </DialogCloseButton>
      </header>
      <div className="grid grid-cols-12 gap-gutter-lg items-stretch">
        <div className="col-span-5 rounded-md bg-surface-container-lowest border border-outline-variant/50 p-gutter-md flex flex-col justify-between gap-gutter-md">
          <div className="border border-primary/30 rounded-sm p-gutter-md flex flex-col items-center text-center gap-gutter-sm">
            <div className="w-8 h-8 rounded-full bg-serenity/30 text-on-serenity flex items-center justify-center">
              <Icon name="workspace_premium" className="text-[18px]" />
            </div>
            <span className="font-label text-label-sm text-primary">제 2026-0142 호</span>
            <h2 className="font-title text-title-md text-on-surface">마이스터 역량 인증서</h2>
            <div className="w-full border-t border-outline-variant/30 pt-gutter-sm flex flex-col gap-gutter-xs text-left">
              {items.map((item) => (
                <div key={item.caption} className="flex items-center justify-between">
                  <span className="font-label text-label-sm text-on-surface-variant">
                    {item.caption}
                  </span>
                  <span className={cn("font-label text-label-md", item.className)}>
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
            <div className="w-full pt-gutter-sm border-t border-outline-variant/30 flex flex-col items-center gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface-variant">
                2026년 12월 23일
              </span>
              <span className="font-label text-label-md text-on-surface">
                부산소프트웨어마이스터고등학교장
              </span>
            </div>
          </div>
        </div>
        <div className="col-span-7 flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">발급 기준</span>
              <SegmentedControl
                label="발급 기준"
                items={[{ label: "당해 학년도" }, { label: "3년 누적" }]}
              />
            </div>
            <label className="rounded-md bg-surface-container-lowest border border-outline-variant/40 px-gutter-md py-gutter-sm flex items-center gap-gutter-sm cursor-pointer">
              <input
                type="checkbox"
                defaultChecked
                className="rounded border-outline-variant text-primary focus:ring-primary"
              />
              <span className="font-body text-body-md text-on-surface">영역별 점수 포함</span>
            </label>
          </div>
          <div className="rounded-md bg-tertiary-container/60 text-on-tertiary-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
            <Icon name="info" className="text-[18px] shrink-0 mt-0.5" />
            <p className="font-body text-body-sm text-pretty">
              인증 상태가 8 · 수여일 때만 공식 인증서가 발급됩니다.
            </p>
          </div>
        </div>
      </div>
      <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
        <Button variant="text" size="compact" pill closesDialog>
          취소
        </Button>
        <Button variant="primary" size="md" pill className="gap-gutter-sm">
          <Icon name="print" className="text-[18px]" />
          인쇄
        </Button>
      </footer>
    </DialogFrame>
  );
}

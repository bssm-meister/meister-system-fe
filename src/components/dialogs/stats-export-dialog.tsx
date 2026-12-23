import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";
import { RadioCard } from "@/components/ui/radio-card";
import { SegmentedControl } from "@/components/ui/segmented-control";

const items = [
  { text: "영역별 점수" },
  { text: "인증 상태" },
  { text: "봉사시간" },
  { text: "상벌점" },
];

export default function StatsExportDialog() {
  return (
    <DialogFrame
      labelledBy="stats-export-title"
      describedBy="stats-export-desc"
      className="max-w-[560px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="stats-export-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            통계 내보내기
          </h1>
          <p
            id="stats-export-desc"
            className="font-body text-body-md text-on-surface-variant text-pretty"
          >
            인증 현황과 포함 항목을 선택해 통계 파일을 내려받습니다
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
        <fieldset className="flex flex-col gap-gutter-xs">
          <legend className="font-label text-label-md text-on-surface mb-1">대상 범위</legend>
          <div className="grid grid-cols-3 gap-gutter-sm">
            <RadioCard name="export-scope" value="school" label="학교 전체" defaultChecked />
            <RadioCard name="export-scope" value="grade" label="학년" />
            <RadioCard name="export-scope" value="class" label="반" />
          </div>
        </fieldset>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="export-year" className="font-label text-label-md text-on-surface">
            학년도
          </label>
          <select
            id="export-year"
            className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            defaultValue="2026학년도"
          >
            <option>2026학년도</option>
            <option>2025학년도</option>
            <option>2024학년도</option>
          </select>
        </div>
        <fieldset className="flex flex-col gap-gutter-xs">
          <legend className="font-label text-label-md text-on-surface mb-1">포함 항목</legend>
          <div className="grid grid-cols-2 gap-gutter-sm">
            {items.map((item) => (
              <label
                key={item.text}
                className="rounded-md bg-surface-container-lowest border border-outline-variant/40 px-gutter-md py-gutter-sm flex items-center gap-gutter-sm cursor-pointer"
              >
                <input
                  type="checkbox"
                  defaultChecked
                  className="rounded border-outline-variant text-primary focus:ring-primary"
                />
                <span className="font-body text-body-md text-on-surface">{item.text}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">파일 형식</span>
          <SegmentedControl label="파일 형식" items={[{ label: "XLSX" }, { label: "CSV" }]} />
        </div>
        <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="download" className="text-[18px]" />
            내보내기
          </Button>
        </footer>
      </DialogForm>
    </DialogFrame>
  );
}

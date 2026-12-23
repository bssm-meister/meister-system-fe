import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";

const items = [
  { text: "평가 항목" },
  { text: "등급 급간" },
  { text: "생활규정" },
  { text: "봉사시간 기준" },
];

export default function YearCreateDialog() {
  return (
    <DialogFrame
      labelledBy="year-create-title"
      describedBy="year-create-desc"
      className="max-w-[560px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="year-create-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            학년도 생성 · 기준 복제
          </h1>
          <p
            id="year-create-desc"
            className="font-body text-body-md text-on-surface-variant text-pretty"
          >
            새 학년도를 생성하고 이전 학년도의 기준표를 복제합니다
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
        <div className="grid grid-cols-2 gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="new-year" className="font-label text-label-md text-on-surface">
              학년도
            </label>
            <input
              id="new-year"
              type="number"
              defaultValue="2027"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="copy-source-year" className="font-label text-label-md text-on-surface">
              복제할 기준
            </label>
            <select
              id="copy-source-year"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              defaultValue="2026학년도"
            >
              <option>2026학년도</option>
              <option>2025학년도</option>
            </select>
          </div>
        </div>
        <fieldset className="flex flex-col gap-gutter-xs">
          <legend className="font-label text-label-md text-on-surface mb-1">복제할 항목</legend>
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
        <div className="rounded-md bg-tertiary-container/60 text-on-tertiary-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
          <Icon name="info" className="text-[18px] shrink-0 mt-0.5" />
          <p className="font-body text-body-sm text-pretty">
            일회용 임시 항목은 복제되지 않습니다.
          </p>
        </div>
        <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="add_circle" className="text-[18px]" />
            학년도 만들기
          </Button>
        </footer>
      </DialogForm>
    </DialogFrame>
  );
}

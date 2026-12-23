import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";

const items = [
  { caption: "평일 기본", htmlFor: "cap-weekday", id: "cap-weekday", value: "2" },
  {
    caption: "평일 사유 제출",
    htmlFor: "cap-weekday-reason",
    id: "cap-weekday-reason",
    value: "8",
  },
  { caption: "휴일", htmlFor: "cap-holiday", id: "cap-holiday", value: "8" },
  { caption: "교내 도우미 (학기당)", htmlFor: "cap-helper", id: "cap-helper", value: "20" },
];

export default function VolunteerCriteriaDialog() {
  return (
    <DialogFrame
      labelledBy="vol-criteria-title"
      describedBy="vol-criteria-desc"
      className="max-w-[600px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="vol-criteria-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            봉사시간 기준
          </h1>
          <p
            id="vol-criteria-desc"
            className="font-body text-body-md text-on-surface-variant text-pretty"
          >
            졸업 누적 목표 시간과 유형별 인정 상한을 설정합니다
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
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="vol-goal" className="font-label text-label-md text-on-surface">
            3년 누적 목표 시간
          </label>
          <input
            id="vol-goal"
            type="number"
            defaultValue="85"
            className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <fieldset className="flex flex-col gap-gutter-sm">
          <legend className="font-label text-label-md text-on-surface mb-1">인정 상한</legend>
          <div className="grid grid-cols-2 gap-gutter-md">
            {items.map((item) => (
              <div key={item.caption} className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor={item.htmlFor}
                  className="font-label text-label-md text-on-surface-variant"
                >
                  {item.caption}
                </label>
                <input
                  id={item.id}
                  type="number"
                  defaultValue={item.value}
                  className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>
            ))}
          </div>
        </fieldset>
        <div
          role="note"
          className="rounded-md bg-surface-container-low/80 border border-outline-variant/40 px-gutter-md py-gutter-sm flex items-start gap-gutter-sm"
        >
          <Icon name="info" className="text-[18px] text-on-surface-variant mt-0.5 shrink-0" />
          <p className="font-body text-body-sm text-on-surface-variant text-pretty">
            시간→점수 환산은 인성/직업의식 영역의{" "}
            <span className="font-mono text-mono-sm text-on-surface">HOURLY_ACCUMULATED</span>{" "}
            규칙에서 정합니다
          </p>
        </div>
        <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="save" className="text-[18px]" />
            저장
          </Button>
        </footer>
      </DialogForm>
    </DialogFrame>
  );
}

import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";

export default function VolunteerDisciplineDialog() {
  return (
    <DialogFrame
      labelledBy="vol-disc-title"
      describedBy="vol-disc-desc"
      className="max-w-[560px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="vol-disc-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            봉사시간 부여
          </h1>
          <p
            id="vol-disc-desc"
            className="font-body text-body-md text-on-surface-variant text-pretty"
          >
            교내 선도위원회 처분에 따른 징계 봉사 시간을 기록합니다.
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
        <SegmentedControl
          label="봉사 유형"
          defaultIndex={1}
          items={[
            { label: "일반 봉사 부여", dialog: "volunteer-grant" },
            { label: "징계(선도) 봉사 등록" },
          ]}
        />
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">대상 학생</span>
          <div className="flex flex-wrap items-center gap-gutter-xs">
            <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-primary-soft text-primary border border-primary/40 font-label tabular-nums whitespace-nowrap">
              <Icon name="check" className="text-[16px]" />
              <span className="font-label text-label-md">정우진 2104</span>
            </span>
            <button
              type="button"
              className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full border border-outline-variant/60 bg-surface-container-lowest text-on-surface hover:bg-surface-container font-label whitespace-nowrap"
            >
              <Icon name="group_add" className="text-[16px] text-primary" />
              <span className="font-label text-label-md">학급에서 선택</span>
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="disc-date" className="font-label text-label-md text-on-surface">
              활동일
            </label>
            <input
              id="disc-date"
              type="text"
              defaultValue="2026.11.22"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="disc-hours" className="font-label text-label-md text-on-surface">
              봉사 시간
            </label>
            <input
              id="disc-hours"
              type="number"
              defaultValue="5"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="disc-reason" className="font-label text-label-md text-on-surface">
            사유
          </label>
          <input
            id="disc-reason"
            type="text"
            defaultValue="기숙사 생활규정 위반(무단 외출) 선도 처분"
            className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <div
          role="alert"
          className="rounded-md bg-error-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm"
        >
          <p className="font-body text-body-sm text-on-error-container text-pretty tabular-nums">
            졸업 85시간 실적과 생활기록부 봉사 실적에서 완전히 빠집니다.
          </p>
        </div>
        <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="gavel" className="text-[18px]" />
            징계 봉사 등록
          </Button>
        </footer>
      </DialogForm>
    </DialogFrame>
  );
}

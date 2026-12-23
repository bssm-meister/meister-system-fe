import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";

export default function VolunteerApplyDialog() {
  return (
    <DialogFrame
      labelledBy="vol-apply-title"
      describedBy="vol-apply-desc"
      className="max-w-[640px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="vol-apply-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            봉사활동 신청
          </h1>
          <p
            id="vol-apply-desc"
            className="font-body text-body-md text-on-surface-variant text-pretty"
          >
            봉사활동 실적을 신청하거나 비포털 사전 계획서를 제출합니다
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
          label="신청 방식"
          items={[{ label: "포털" }, { label: "비포털 사전 계획서" }]}
        />
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="vol-name" className="font-label text-label-md text-on-surface">
            활동명
          </label>
          <input
            id="vol-name"
            type="text"
            defaultValue="지역 아동센터 코딩 교육 멘토링"
            className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <div className="grid grid-cols-3 gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="vol-scope" className="font-label text-label-md text-on-surface">
              구분
            </label>
            <select
              id="vol-scope"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              defaultValue="교외"
            >
              <option>교내</option>
              <option>교외</option>
            </select>
          </div>
          <div className="col-span-2 flex flex-col gap-gutter-xs">
            <label htmlFor="vol-org" className="font-label text-label-md text-on-surface">
              기관명
            </label>
            <input
              id="vol-org"
              type="text"
              defaultValue="부산강서지역아동센터"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="vol-date" className="font-label text-label-md text-on-surface">
              활동일
            </label>
            <input
              id="vol-date"
              type="text"
              defaultValue="2026.11.23"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="vol-hours" className="font-label text-label-md text-on-surface">
              신청 시간
            </label>
            <input
              id="vol-hours"
              type="number"
              defaultValue="4"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>
        <div className="rounded-md bg-tertiary-container/60 text-on-tertiary-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
          <Icon name="info" className="text-[18px] shrink-0 mt-0.5" />
          <p className="font-body text-body-sm text-pretty tabular-nums">
            평일 2h(사유서 최대 8h) · 휴일 8h · 교내 도우미 학기 20h
          </p>
        </div>
        <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="volunteer_activism" className="text-[18px]" />
            신청
          </Button>
        </footer>
      </DialogForm>
    </DialogFrame>
  );
}

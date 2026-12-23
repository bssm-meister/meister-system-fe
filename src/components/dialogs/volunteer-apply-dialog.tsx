import { Button } from "@/components/ui/button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";

export default function VolunteerApplyDialog() {
  return (
    <DialogFrame
      labelledBy="vol-apply-title"
      describedBy="vol-apply-desc"
      className="max-w-[640px]"
    >
      <DialogHeader
        titleId="vol-apply-title"
        title="봉사활동 신청"
        descriptionId="vol-apply-desc"
        description="봉사활동 실적을 신청하거나 비포털 사전 계획서를 제출합니다"
      />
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
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="volunteer_activism" className="text-[18px]" />
            신청
          </Button>
        </DialogFooter>
      </DialogForm>
    </DialogFrame>
  );
}

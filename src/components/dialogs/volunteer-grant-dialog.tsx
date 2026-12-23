"use client";

import { Button } from "@/components/ui/button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";
import { RadioCard } from "@/components/ui/radio-card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn } from "@/lib/cn";

const example = { students: ["김민준 2107", "박서윤 2109", "한소희 2112"] };

const fields = [
  {
    label: "기관",
    htmlFor: "vol-org",
    id: "vol-org",
    type: "text",
    value: "본교",
    className: "font-body text-body-md",
  },
  {
    label: "활동일",
    htmlFor: "vol-date",
    id: "vol-date",
    type: "text",
    value: "2026.11.22",
    className: "font-body text-body-md tabular-nums",
  },
  {
    label: "부여 시간",
    htmlFor: "vol-hours",
    id: "vol-hours",
    type: "number",
    value: "4",
    className: "font-title text-title-md tabular-nums",
  },
];

export default function VolunteerGrantDialog() {
  const { students } = useDialogData(example);

  return (
    <DialogFrame
      labelledBy="vol-grant-title"
      describedBy="vol-grant-desc"
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="vol-grant-title"
        title="봉사시간 부여"
        descriptionId="vol-grant-desc"
        description="선택한 학생에게 봉사시간을 즉시 승인 등록합니다."
      />
      <DialogForm className="flex flex-col gap-gutter-md">
        <SegmentedControl
          label="봉사 유형"
          items={[
            { label: "일반 봉사 부여" },
            { label: "징계(선도) 봉사 등록", dialog: "volunteer-discipline" },
          ]}
        />
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">대상 학생</span>
          <div className="flex flex-wrap items-center gap-gutter-xs">
            {students.map((student) => (
              <span
                key={student}
                className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-primary-soft text-primary border border-primary/40 font-label tabular-nums whitespace-nowrap"
              >
                <Icon name="check" className="text-[16px]" />
                <span className="font-label text-label-md">{student}</span>
              </span>
            ))}
            <button
              type="button"
              className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full border border-outline-variant/60 bg-surface-container-lowest text-on-surface hover:bg-surface-container font-label whitespace-nowrap"
            >
              <Icon name="group_add" className="text-[16px] text-primary" />
              <span className="font-label text-label-md">학급에서 선택</span>
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-gutter-sm">
          <RadioCard name="vol-location" value="inside" label="교내" defaultChecked />
          <RadioCard name="vol-location" value="outside" label="교외" />
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="vol-activity" className="font-label text-label-md text-on-surface">
            활동명
          </label>
          <input
            id="vol-activity"
            type="text"
            defaultValue="학교 축제 운영 지원"
            className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-gutter-sm max-md:*:first:col-span-2">
          {fields.map((item) => (
            <div key={item.label} className="flex flex-col gap-gutter-xs">
              <label htmlFor={item.htmlFor} className="font-label text-label-md text-on-surface">
                {item.label}
              </label>
              <input
                id={item.id}
                name={item.id}
                type={item.type}
                defaultValue={item.value}
                className={cn(
                  "w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20",
                  item.className,
                )}
              />
            </div>
          ))}
        </div>
        <div
          role="note"
          className="rounded-md bg-surface-container-low/80 border border-outline-variant/40 px-gutter-md py-gutter-sm flex items-start gap-gutter-sm"
        >
          <Icon name="info" className="text-[18px] text-on-surface-variant mt-0.5 shrink-0" />
          <p className="font-body text-body-sm text-on-surface-variant text-pretty tabular-nums">
            징계(선도) 봉사는 위 탭에서 따로 등록합니다 · 인증 85시간 미산입
          </p>
        </div>
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="check_circle" className="text-[18px]" />
            <span className="font-label text-label-lg tabular-nums">
              {students.length}명에게 즉시 승인 등록
            </span>
          </Button>
        </DialogFooter>
      </DialogForm>
    </DialogFrame>
  );
}

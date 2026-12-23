import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";
import { RadioCard } from "@/components/ui/radio-card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn } from "@/lib/cn";

const items = [{ label: "김민준 2107" }, { label: "박서윤 2109" }, { label: "한소희 2112" }];

const items2 = [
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
  return (
    <DialogFrame
      labelledBy="vol-grant-title"
      describedBy="vol-grant-desc"
      className="max-w-[560px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="vol-grant-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            봉사시간 부여
          </h1>
          <p
            id="vol-grant-desc"
            className="font-body text-body-md text-on-surface-variant text-pretty"
          >
            선택한 학생에게 봉사시간을 즉시 승인 등록합니다.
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
          items={[
            { label: "일반 봉사 부여" },
            { label: "징계(선도) 봉사 등록", dialog: "volunteer-discipline" },
          ]}
        />
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">대상 학생</span>
          <div className="flex flex-wrap items-center gap-gutter-xs">
            {items.map((item) => (
              <span
                key={item.label}
                className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-primary-soft text-primary border border-primary/40 font-label tabular-nums whitespace-nowrap"
              >
                <Icon name="check" className="text-[16px]" />
                <span className="font-label text-label-md">{item.label}</span>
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
        <div className="grid grid-cols-3 gap-gutter-sm">
          {items2.map((item) => (
            <div key={item.label} className="flex flex-col gap-gutter-xs">
              <label htmlFor={item.htmlFor} className="font-label text-label-md text-on-surface">
                {item.label}
              </label>
              <input
                id={item.id}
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
        <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="check_circle" className="text-[18px]" />
            <span className="font-label text-label-lg tabular-nums">3명에게 즉시 승인 등록</span>
          </Button>
        </footer>
      </DialogForm>
    </DialogFrame>
  );
}

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";

const items: Array<{ checked?: boolean; text: string; caption: string }> = [
  { checked: true, text: "실적 Excel 업로드", caption: "EXCEL_UPLOAD" },
  { text: "2단계 일괄 확정", caption: "BATCH_CONFIRM" },
  { checked: true, text: "인증위원회 심의", caption: "COMMITTEE_DELIBERATE" },
];

export default function RolesEditDialog() {
  return (
    <DialogFrame
      labelledBy="teacher-role-title"
      describedBy="teacher-role-desc"
      className="max-w-[560px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="teacher-role-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            직책 · 위임 권한
          </h1>
          <p
            id="teacher-role-desc"
            className="font-body text-body-md text-on-surface-variant text-pretty"
          >
            교사의 담임 직책과 위임된 심사·확정 권한을 설정합니다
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
        <div className="pb-gutter-md border-b border-outline-variant/40 flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <div className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-label-md shrink-0">
              이
            </div>
            <div className="flex flex-col">
              <span className="font-title text-title-md text-on-surface">이서연</span>
              <span className="font-label text-label-md text-on-surface-variant">
                t_lsy · lsy@bssm.hs.kr
              </span>
            </div>
          </div>
          <Badge tone="serenity">교사</Badge>
        </div>
        <SegmentedControl
          label="교사 직책"
          items={[{ label: "정담임" }, { label: "부담임" }, { label: "일반교사" }]}
        />
        <div className="grid grid-cols-2 gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="role-grade" className="font-label text-label-md text-on-surface">
              학년
            </label>
            <input
              id="role-grade"
              type="number"
              defaultValue="2"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="role-class" className="font-label text-label-md text-on-surface">
              반
            </label>
            <input
              id="role-class"
              type="number"
              defaultValue="1"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>
        <fieldset className="flex flex-col gap-gutter-xs">
          <legend className="font-label text-label-md text-on-surface mb-1">위임 권한</legend>
          <div className="divide-y divide-outline-variant/40 border-t border-outline-variant/40">
            {items.map((item) => (
              <label
                key={item.text}
                className="px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md cursor-pointer"
              >
                <div className="flex items-center gap-gutter-sm">
                  <input
                    type="checkbox"
                    defaultChecked={item.checked}
                    className="rounded border-outline-variant text-primary focus:ring-primary"
                  />
                  <span className="font-body text-body-md text-on-surface">{item.text}</span>
                </div>
                <span className="font-mono text-mono-sm text-on-surface-variant">
                  {item.caption}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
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

import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Switch } from "@/components/ui/switch";

export default function RuleEditDialog() {
  return (
    <DialogFrame
      labelledBy="rule-edit-title"
      describedBy="rule-edit-desc"
      className="max-w-[560px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="rule-edit-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            생활규정 항목 편집
          </h1>
          <p
            id="rule-edit-desc"
            className="font-body text-body-md text-on-surface-variant text-pretty"
          >
            상벌점 부여 시 기본 적용되는 규정 코드와 배점을 수정합니다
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
            <label htmlFor="rule-code" className="font-label text-label-md text-on-surface">
              규정 코드
            </label>
            <input
              id="rule-code"
              type="text"
              defaultValue="DM-04"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-mono text-body-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="rule-cat" className="font-label text-label-md text-on-surface">
              분류
            </label>
            <input
              id="rule-cat"
              type="text"
              defaultValue="기숙사"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="rule-name" className="font-label text-label-md text-on-surface">
            항목명
          </label>
          <input
            id="rule-name"
            type="text"
            defaultValue="점호 불참"
            className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <div className="grid grid-cols-2 gap-gutter-md items-end">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">구분</span>
            <SegmentedControl
              label="상벌점 구분"
              defaultIndex={1}
              items={[{ label: "상점" }, { label: "벌점" }]}
            />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="rule-score" className="font-label text-label-md text-on-surface">
              기본 배점
            </label>
            <input
              id="rule-score"
              type="text"
              defaultValue="−3"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-error tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="rule-desc" className="font-label text-label-md text-on-surface">
            설명
          </label>
          <input
            id="rule-desc"
            type="text"
            defaultValue="사전 외박·외출 승인 없이 기숙사 정기 점호에 불참한 경우"
            className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <div className="rounded-md bg-surface-container-lowest border border-outline-variant/40 px-gutter-md py-gutter-sm flex items-center justify-between">
          <span className="font-title text-title-md text-on-surface">사용 중</span>
          <Switch aria-label="사용 중" defaultChecked />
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

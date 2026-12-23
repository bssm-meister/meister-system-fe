import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";

export default function AreaEditDialog() {
  return (
    <DialogFrame
      labelledBy="area-edit-title"
      describedBy="area-edit-desc"
      className="max-w-[560px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="area-edit-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            영역 정보 수정
          </h1>
          <p
            id="area-edit-desc"
            className="font-body text-body-md text-on-surface-variant text-pretty"
          >
            인증 영역의 명칭과 만점·표시 순서를 수정합니다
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
          <label htmlFor="area-name" className="font-label text-label-md text-on-surface">
            영역명
          </label>
          <input
            id="area-name"
            type="text"
            defaultValue="외국어 능력"
            className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <div className="grid grid-cols-2 gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="area-max" className="font-label text-label-md text-on-surface">
              만점
            </label>
            <input
              id="area-max"
              type="number"
              defaultValue="180"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="area-order" className="font-label text-label-md text-on-surface">
              정렬 순서
            </label>
            <input
              id="area-order"
              type="number"
              defaultValue="5"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="area-desc" className="font-label text-label-md text-on-surface">
            설명
          </label>
          <textarea
            id="area-desc"
            rows={3}
            className="w-full px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
            defaultValue="TOEIC·TOEFL·JLPT 등 공인 어학 성적과 교내 외국어 역량 인증 활동을 평가합니다."
          />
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

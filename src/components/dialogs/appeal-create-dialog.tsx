import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

export default function AppealCreateDialog() {
  return (
    <DialogFrame
      labelledBy="student-appeal-title"
      describedBy="student-appeal-desc"
      className="max-w-[600px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="student-appeal-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            학생 이의신청
          </h1>
          <p
            id="student-appeal-desc"
            className="font-body text-body-md text-on-surface-variant text-pretty"
          >
            교내 해커톤 장려상 · 인정 20점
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
        <div className="grid grid-cols-2 gap-gutter-md rounded-md bg-surface-container-low p-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface-variant">현재 인정 점수</span>
            <span className="font-title text-title-lg text-on-surface tabular-nums">현재 20점</span>
          </div>
          <div className="flex flex-col gap-gutter-xs pl-gutter-md border-l border-outline-variant/40">
            <span className="font-label text-label-md text-on-surface-variant">
              기준표 권장 점수
            </span>
            <span className="font-title text-title-lg text-primary tabular-nums">권장 25점</span>
          </div>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="appeal-reason" className="font-label text-label-md text-on-surface">
            이의 사유
          </label>
          <textarea
            id="appeal-reason"
            rows={3}
            className="w-full px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
            defaultValue="장려상은 3위에 해당하므로 2구간 점수(25점)가 맞다고 생각합니다."
          />
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">증빙 자료 (선택)</span>
          <div className="rounded-md border border-dashed border-outline bg-surface-container-lowest px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-sm min-w-0">
              <Icon name="attach_file" className="text-[20px] text-on-surface-variant shrink-0" />
              <span className="font-body text-body-sm text-on-surface-variant">
                대회 규정집 또는 추가 확인서를 첨부할 수 있습니다
              </span>
            </div>
            <button
              type="button"
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-sm py-gutter-xs min-h-9 rounded-full bg-surface-container text-on-surface font-label hover:bg-surface-container-highest transition-colors duration-state-change whitespace-nowrap shrink-0"
            >
              <Icon name="upload_file" className="text-[16px]" />
              <span className="font-label text-label-md">파일 선택</span>
            </button>
          </div>
        </div>
        <div className="rounded-md bg-tertiary-container/60 text-on-tertiary-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
          <Icon name="info" className="text-[18px] shrink-0 mt-0.5" />
          <p className="font-body text-body-sm text-pretty">
            이의신청은 결과 통보 후 7일 안에 한 번만 할 수 있습니다.
          </p>
        </div>
        <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="gavel" className="text-[18px]" />
            이의신청
          </Button>
        </footer>
      </DialogForm>
    </DialogFrame>
  );
}

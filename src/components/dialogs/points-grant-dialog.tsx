import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";

export default function PointsGrantDialog() {
  return (
    <DialogFrame
      labelledBy="points-grant-title"
      describedBy="points-grant-desc"
      className="max-w-[560px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="points-grant-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            생활규정 기반 상벌점 부여
          </h1>
          <p
            id="points-grant-desc"
            className="font-body text-body-md text-on-surface-variant text-pretty"
          >
            생활규정 항목을 선택하면 구분과 배점이 자동으로 채워집니다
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
          <span className="font-label text-label-md text-on-surface">대상 학생</span>
          <div className="flex flex-wrap items-center gap-gutter-xs">
            <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-primary-soft text-primary border border-primary/40 font-label tabular-nums whitespace-nowrap">
              <Icon name="person" className="text-[16px]" />
              <span className="font-label text-label-md">김민준 2107</span>
            </span>
          </div>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="points-rule" className="font-label text-label-md text-on-surface">
            생활규정
          </label>
          <select
            id="points-rule"
            className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            defaultValue="DM-04"
          >
            <option value="DM-04">기숙사 · 점호 불참 (DM-04)</option>
            <option value="DM-02">기숙사 · 무단 외출 (DM-02)</option>
            <option value="MR-01">선행 · 교내 환경 미화 봉사 (MR-01)</option>
          </select>
        </div>
        <div className="rounded-md bg-surface-container-lowest border border-outline-variant/40 px-gutter-md py-gutter-sm grid grid-cols-2 gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-md text-on-surface-variant">구분</span>
            <Badge tone="error" className="whitespace-nowrap">
              벌점
            </Badge>
          </div>
          <div className="flex items-center justify-between gap-gutter-sm border-l border-outline-variant/40 pl-gutter-md">
            <span className="font-label text-label-md text-on-surface-variant">점수</span>
            <span className="font-title text-title-md text-error tabular-nums">−3</span>
          </div>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="points-date" className="font-label text-label-md text-on-surface">
            발생일 (필수)
          </label>
          <input
            id="points-date"
            type="text"
            defaultValue="2026.11.25"
            className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="points-memo" className="font-label text-label-md text-on-surface">
            메모
          </label>
          <input
            id="points-memo"
            type="text"
            defaultValue="21:30 기숙사 인원 점검 미참석"
            className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="check_circle" className="text-[18px]" />
            부여
          </Button>
        </footer>
      </DialogForm>
    </DialogFrame>
  );
}

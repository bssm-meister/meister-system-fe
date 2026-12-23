import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

export default function PointsEditDialog() {
  return (
    <DialogFrame
      labelledBy="points-edit-title"
      describedBy="points-edit-desc"
      className="max-w-[560px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="points-edit-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            상벌점 수정
          </h1>
          <p
            id="points-edit-desc"
            className="font-body text-body-md text-on-surface-variant text-pretty"
          >
            부여된 상벌점 기록의 점수와 발생일·사유를 수정합니다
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
        <div className="flex items-center gap-gutter-sm">
          <span className="font-label text-label-md text-on-surface-variant">대상 학생</span>
          <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-surface-container-lowest border border-outline-variant/60 text-on-surface">
            <span className="w-5 h-5 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-label-sm">
              김
            </span>
            <span className="font-label text-label-md tabular-nums">김민준 2107</span>
          </span>
        </div>
        <div className="rounded-md bg-surface-container-lowest border border-outline-variant/40 px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md">
          <div className="flex flex-col">
            <span className="font-label text-label-md text-on-surface-variant">생활규정 항목</span>
            <span className="font-title text-title-md text-on-surface">
              기숙사 · 점호 불참 (DM-04)
            </span>
          </div>
          <Badge tone="error">벌점</Badge>
        </div>
        <div className="grid grid-cols-2 gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="edit-score" className="font-label text-label-md text-on-surface">
              점수
            </label>
            <input
              id="edit-score"
              type="text"
              defaultValue="−3"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-error tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="edit-date" className="font-label text-label-md text-on-surface">
              발생일
            </label>
            <input
              id="edit-date"
              type="text"
              defaultValue="2026.11.25"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between">
            <label htmlFor="edit-reason" className="font-label text-label-md text-on-surface">
              수정 사유 (필수)
            </label>
            <span className="font-label text-label-sm text-error">필수 입력</span>
          </div>
          <textarea
            id="edit-reason"
            required
            rows={2}
            className="w-full px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
            defaultValue="사감 교사 확인 결과 외박 신청서 전달 착오로 발생일 및 사유 정정"
          />
        </div>
        <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="edit" className="text-[18px]" />
            수정
          </Button>
        </footer>
      </DialogForm>
    </DialogFrame>
  );
}

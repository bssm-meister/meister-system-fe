import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";

export default function InviteCodeDialog() {
  return (
    <DialogFrame
      labelledBy="invite-codes-title"
      describedBy="invite-codes-desc"
      className="max-w-[560px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="invite-codes-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            초대 코드 발급
          </h1>
          <p
            id="invite-codes-desc"
            className="font-body text-body-md text-on-surface-variant text-pretty"
          >
            신규 학생 또는 교사 계정을 위한 1회용 가입 코드를 생성합니다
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
          label="초대 대상"
          size="lg"
          items={[{ label: "학생" }, { label: "교사" }]}
        />
        <div className="grid grid-cols-2 gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between">
              <label htmlFor="invite-count" className="font-label text-label-md text-on-surface">
                발급 개수
              </label>
              <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                최대 200개
              </span>
            </div>
            <input
              id="invite-count"
              type="number"
              defaultValue="80"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="invite-expiry" className="font-label text-label-md text-on-surface">
              유효 기간
            </label>
            <input
              id="invite-expiry"
              type="text"
              defaultValue="14일"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="invite-memo" className="font-label text-label-md text-on-surface">
            메모
          </label>
          <input
            id="invite-memo"
            type="text"
            defaultValue="2026학년도 신입생 1차 일괄 초대"
            className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <div className="rounded-md bg-surface-container-lowest border border-outline-variant/40 px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md">
          <span className="font-mono text-mono-sm text-on-surface tabular-nums">
            INV-2026-BSSM-A1B2 외 79개
          </span>
          <div className="flex items-center gap-gutter-sm shrink-0">
            <button
              type="button"
              className="inline-flex items-center gap-gutter-xs text-primary font-label hover:underline whitespace-nowrap"
            >
              <Icon name="content_copy" className="text-[16px]" />
              <span className="font-label text-label-md">복사</span>
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-gutter-xs text-primary font-label hover:underline whitespace-nowrap"
            >
              <Icon name="download" className="text-[16px]" />
              <span className="font-label text-label-md">CSV 받기</span>
            </button>
          </div>
        </div>
        <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="confirmation_number" className="text-[18px]" />
            발급
          </Button>
        </footer>
      </DialogForm>
    </DialogFrame>
  );
}

import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";
import { RadioCard } from "@/components/ui/radio-card";

export default function VolunteerReviewDialog() {
  return (
    <DialogFrame
      labelledBy="vol-review-title"
      describedBy="vol-review-desc"
      className="max-w-[720px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="vol-review-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            봉사시간 심사
          </h1>
          <p
            id="vol-review-desc"
            className="font-body text-body-md text-on-surface-variant tabular-nums text-pretty"
          >
            이도윤 2115 · 지역아동센터 학습 멘토링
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
        <div className="grid grid-cols-12 gap-gutter-md">
          <div className="col-span-6 rounded-md bg-surface-container-low p-gutter-md flex flex-col justify-between gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm min-w-0">
                <div className="w-9 h-9 rounded-sm bg-primary-soft text-primary flex items-center justify-center shrink-0">
                  <Icon name="description" className="text-[18px]" />
                </div>
                <div className="min-w-0">
                  <div className="font-title text-title-md text-on-surface truncate">
                    1365_봉사활동확인서.pdf
                  </div>
                  <div className="font-label text-label-md text-on-surface-variant tabular-nums">
                    840 KB · 확인서 미리보기
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="font-label text-label-md text-primary hover:underline shrink-0 whitespace-nowrap"
              >
                원본 열기
              </button>
            </div>
            <div className="flex-1 min-h-[210px] flex flex-col items-center justify-center gap-gutter-sm p-gutter-md text-center">
              <Icon name="verified_user" className="text-[40px] text-primary" />
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-title text-title-md text-on-surface">
                  1365 자원봉사포털 확인서
                </span>
                <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                  2026.11.15 · 신청 10시간 (기존 누적 2시간)
                </span>
              </div>
            </div>
          </div>
          <div className="col-span-6 flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="vol-review-hours"
                className="font-label text-label-md text-on-surface"
              >
                인정 시간 조정
              </label>
              <input
                id="vol-review-hours"
                type="number"
                defaultValue="4"
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div
              role="alert"
              className="rounded-md bg-warning-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm"
            >
              <p className="font-body text-body-sm text-on-warning-container text-pretty tabular-nums">
                1일 인정 상한(8시간)을 넘습니다
              </p>
            </div>
            <fieldset className="flex flex-col gap-gutter-xs">
              <legend className="font-label text-label-md text-on-surface mb-1">심사 판정</legend>
              <div className="grid grid-cols-2 gap-gutter-sm">
                <RadioCard name="vol-review-decision" value="approve" label="승인" defaultChecked />
                <RadioCard name="vol-review-decision" value="reject" label="반려" />
              </div>
            </fieldset>
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="vol-review-reason"
                className="font-label text-label-md text-on-surface"
              >
                사유
              </label>
              <input
                id="vol-review-reason"
                type="text"
                defaultValue="1일 최대 인정 시간(8시간) 기준에 따라 4시간으로 조정 승인"
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
        </div>
        <footer className="flex items-center justify-end gap-gutter-sm">
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="check_circle" className="text-[18px]" />
            승인
          </Button>
        </footer>
      </DialogForm>
    </DialogFrame>
  );
}

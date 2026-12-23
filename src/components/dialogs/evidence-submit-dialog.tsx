import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";

export default function EvidenceSubmitDialog() {
  return (
    <DialogFrame
      labelledBy="sub-new-title"
      describedBy="sub-new-desc"
      className="max-w-[640px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="sub-new-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            증빙 신규 제출
          </h1>
          <p
            id="sub-new-desc"
            className="font-body text-body-md text-on-surface-variant text-pretty"
          >
            인증 영역과 세부 항목을 선택해 증빙 자료를 등록합니다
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
        <div className="flex items-center">
          <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-primary-soft text-on-primary-soft">
            <span className="font-label text-label-md">AI 추천: 외국어 능력 › 공인 어학</span>
          </span>
        </div>
        <div className="grid grid-cols-2 gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="sub-area" className="font-label text-label-md text-on-surface">
              영역
            </label>
            <select
              id="sub-area"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              defaultValue="외국어 능력"
            >
              <option>외국어 능력</option>
              <option>직업기초능력</option>
              <option>전문기술역량</option>
              <option>인성/직업의식</option>
              <option>인문학적 소양</option>
            </select>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="sub-item" className="font-label text-label-md text-on-surface">
              세부 항목
            </label>
            <select
              id="sub-item"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              defaultValue="공인 어학"
            >
              <option>공인 어학</option>
              <option>교내 외국어 경시</option>
              <option>외국어 말하기 인증</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-gutter-md">
          <div className="col-span-2 flex flex-col gap-gutter-xs">
            <label htmlFor="sub-title" className="font-label text-label-md text-on-surface">
              제목
            </label>
            <input
              id="sub-title"
              type="text"
              defaultValue="TOEIC 성적표 (2회차)"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="sub-date" className="font-label text-label-md text-on-surface">
              활동일
            </label>
            <input
              id="sub-date"
              type="text"
              defaultValue="2026.11.20"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">증빙 파일</span>
          <div className="rounded-md border border-dashed border-outline bg-surface-container-lowest p-gutter-md flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-sm min-w-0">
                <div className="w-9 h-9 rounded-sm bg-primary-soft text-on-primary-soft flex items-center justify-center shrink-0">
                  <Icon name="description" className="text-[20px]" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-label text-label-lg text-on-surface tabular-nums">
                    TOEIC_2회차.pdf · 1.2MB
                  </span>
                  <span className="font-label text-label-md text-on-surface-variant">
                    파일이 첨부되었습니다
                  </span>
                </div>
              </div>
              <Button variant="text" size="sm" pill label="md" className="gap-gutter-xs shrink-0">
                <Icon name="swap_horiz" className="text-[16px]" />
                변경
              </Button>
            </div>
          </div>
          <p className="font-label text-label-md text-on-surface-variant">PDF·이미지 · 최대 10MB</p>
        </div>
        <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="upload_file" className="text-[18px]" />
            제출
          </Button>
        </footer>
      </DialogForm>
    </DialogFrame>
  );
}

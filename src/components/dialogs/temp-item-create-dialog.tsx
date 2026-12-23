import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";

export default function TempItemCreateDialog() {
  return (
    <DialogFrame
      labelledBy="temp-item-dialog-title"
      describedBy="temp-item-dialog-desc"
      className="max-w-[560px] p-gutter-lg gap-gutter-lg"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="temp-item-dialog-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            일회용 임시 항목 만들기
          </h1>
          <p
            id="temp-item-dialog-desc"
            className="font-body text-body-md text-on-surface-variant text-pretty"
          >
            기준표에 없는 활동을 한 번만 부여할 때 씁니다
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
          <label htmlFor="temp-area" className="font-label text-label-md text-on-surface">
            영역
          </label>
          <select
            id="temp-area"
            name="area"
            className="w-full min-h-12 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-lg text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 transition-colors duration-state-change"
            defaultValue="tech"
          >
            <option value="tech">전문기술역량</option>
            <option value="lang">외국어 능력</option>
            <option value="humanities">인문학적 소양</option>
            <option value="character">인성/직업의식</option>
            <option value="basic">직업기초능력</option>
          </select>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="temp-name" className="font-label text-label-md text-on-surface">
            항목명
          </label>
          <input
            id="temp-name"
            name="itemName"
            type="text"
            defaultValue="2026 산학협력 특별 해커톤 멘토링 우수"
            className="w-full min-h-12 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-lg text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 transition-colors duration-state-change"
          />
        </div>
        <div className="grid grid-cols-2 gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="temp-max-score" className="font-label text-label-md text-on-surface">
              배점 상한
            </label>
            <input
              id="temp-max-score"
              name="maxScore"
              type="number"
              defaultValue="20"
              className="w-full min-h-12 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-lg text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 transition-colors duration-state-change"
            />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="temp-grade" className="font-label text-label-md text-on-surface">
              대상 학년 (선택)
            </label>
            <select
              id="temp-grade"
              name="targetGrade"
              className="w-full min-h-12 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-lg text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 transition-colors duration-state-change"
              defaultValue="2"
            >
              <option value="all">전체 학년</option>
              <option value="1">1학년</option>
              <option value="2">2학년</option>
              <option value="3">3학년</option>
            </select>
          </div>
        </div>
        <div
          role="note"
          className="rounded-md bg-surface-container-low/80 border border-outline-variant/40 p-gutter-md flex items-start gap-gutter-sm"
        >
          <Icon name="info" className="text-[18px] text-on-surface-variant mt-0.5 shrink-0" />
          <p className="font-body text-body-sm text-on-surface-variant text-pretty">
            만든 교사만 쓸 수 있고, 한 번 부여하면 바로 소비됩니다. 학생 기준표와 다음 학년도 기준
            복제에는 나오지 않습니다.
          </p>
        </div>
        <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <DialogCloseButton className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-9 rounded-full text-primary font-label hover:bg-primary-soft transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary whitespace-nowrap">
            <span className="font-label text-label-lg">취소</span>
          </DialogCloseButton>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            만들고 부여하기
            <Icon name="arrow_forward" className="text-[18px]" />
          </Button>
        </footer>
      </DialogForm>
    </DialogFrame>
  );
}

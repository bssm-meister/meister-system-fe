"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";

const verdicts = ["전입", "전출", "유급", "휴학", "자퇴"];

const example: {
  name: string;
  code: string;
  previousClass?: string;
  nextClass?: string;
  verdict: string;
  memo?: string;
} = {
  name: "박지성",
  code: "1218",
  previousClass: "1학년 2반 18번 · 소프트웨어개발과",
  nextClass: "2학년 1반 19번",
  verdict: "전입",
  memo: "2026학년도 2학년 1반 편입학 배정 확인 완료",
};

export default function PromotionDetailDialog() {
  const { name, code, previousClass, nextClass, verdict, memo } = useDialogData(example);
  const [, classNo = "", number = ""] = nextClass?.match(/(\d+)반 (\d+)번/) ?? [];

  return (
    <DialogFrame
      labelledBy="promo-review-title"
      describedBy="promo-review-desc"
      className="max-w-[560px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="promo-review-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            진급 변동자 상세 검수
          </h1>
          <p
            id="promo-review-desc"
            className="font-body text-body-md text-on-surface-variant text-pretty"
          >
            학적 변동 사유를 확인하고 진급 반·번호를 수동 지정합니다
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
        <div className="rounded-md bg-surface-container-lowest border border-outline-variant/40 px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <div className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-label-md shrink-0">
              {name[0]}
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-gutter-xs">
                <span className="font-title text-title-md text-on-surface">{name}</span>
                <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                  {code}
                </span>
              </div>
              <span className="font-label text-label-md text-on-surface-variant">
                {previousClass ? `기존 ${previousClass}` : "기존 학적 없음"}
              </span>
            </div>
          </div>
          <Badge tone="warning">검수 필요</Badge>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">변동 구분</span>
          <SegmentedControl
            label="변동 구분"
            defaultIndex={verdicts.indexOf(verdict)}
            items={verdicts.map((label) => ({ label }))}
          />
        </div>
        <div className="grid grid-cols-2 gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="promo-class" className="font-label text-label-md text-on-surface">
              반
            </label>
            <input
              id="promo-class"
              type="number"
              defaultValue={classNo}
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="promo-number" className="font-label text-label-md text-on-surface">
              번호
            </label>
            <input
              id="promo-number"
              type="number"
              defaultValue={Number(number) || ""}
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="promo-memo" className="font-label text-label-md text-on-surface">
            메모
          </label>
          <textarea
            id="promo-memo"
            rows={2}
            className="w-full px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
            defaultValue={memo}
            placeholder="확인한 내용을 적어 주세요"
          />
        </div>
        <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="check_circle" className="text-[18px]" />
            확정
          </Button>
        </footer>
      </DialogForm>
    </DialogFrame>
  );
}

"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";
import { RadioCard } from "@/components/ui/radio-card";

export type AppealReviewData = {
  student: string;
  title: string;
  area: string;
  receivedAt: string;
  reason: string;
  score: number;
  suggested: number;
  max: number;
  /** 미리 채워 두는 심사 의견 */
  comment?: string;
};

const example: AppealReviewData = {
  student: "한소희 2112",
  title: "교내 해커톤 장려상",
  area: "전문기술역량 / 대회",
  receivedAt: "11.22",
  reason: "대회 규정상 장려상은 3위에 해당하므로 2구간 점수(25점)가 맞다고 생각합니다.",
  score: 20,
  suggested: 25,
  max: 40,
  comment: "수상 등급표 기준 3위가 맞아 2구간으로 다시 산정했습니다.",
};

export default function AppealReviewDialog() {
  const { student, title, area, receivedAt, reason, score, suggested, max, comment } =
    useDialogData(example);
  const [accepted, setAccepted] = useState(true);

  return (
    <DialogFrame
      labelledBy="appeal-dialog-title"
      describedBy="appeal-dialog-desc"
      className="max-w-[600px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="appeal-dialog-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            이의신청 심사
          </h1>
          <p
            id="appeal-dialog-desc"
            className="font-body text-body-md text-on-surface-variant tabular-nums text-pretty"
          >
            {student} · {title}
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
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <Badge tone="appeal" className="whitespace-nowrap">
            이의신청
          </Badge>
          <span className="font-label text-label-md text-on-surface-variant tabular-nums">
            {receivedAt} 접수 · {area}
          </span>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">학생 이의 사유</span>
          <div className="pb-gutter-md border-b border-outline-variant/40">
            <p className="font-body text-body-md text-on-surface text-pretty tabular-nums">
              {reason}
            </p>
          </div>
        </div>
        <div className="rounded-md bg-surface-container-low px-gutter-md py-gutter-sm grid grid-cols-2 gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-md text-on-surface-variant">현재 인정 점수</span>
            <span className="font-title text-title-md text-on-surface tabular-nums">{score}점</span>
          </div>
          <div className="flex items-center justify-between gap-gutter-sm border-l border-outline-variant/40 pl-gutter-md">
            <span className="font-label text-label-md text-on-surface-variant">
              규정상 권장 점수
            </span>
            <span className="font-title text-title-md text-primary tabular-nums">
              {suggested}점
            </span>
          </div>
        </div>
        <fieldset className="flex flex-col gap-gutter-xs">
          <legend className="font-label text-label-md text-on-surface mb-1">심사 판정</legend>
          <div className="grid grid-cols-2 gap-gutter-sm">
            <RadioCard
              name="decision"
              value="accept"
              label="인용 · 점수 변경"
              checked={accepted}
              onChange={() => setAccepted(true)}
            />
            <RadioCard
              name="decision"
              value="dismiss"
              label="기각 · 현재 점수 유지"
              checked={!accepted}
              onChange={() => setAccepted(false)}
            />
          </div>
        </fieldset>
        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="appeal-confirmed-score"
            className="font-label text-label-md text-on-surface"
          >
            확정 점수
          </label>
          <div className="flex items-center gap-gutter-md">
            <input
              id="appeal-confirmed-score"
              name="confirmedScore"
              key={String(accepted)}
              type="number"
              min={0}
              max={max}
              readOnly={!accepted}
              defaultValue={accepted ? suggested : score}
              className="w-32 min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 transition-colors duration-state-change"
            />
            <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
              권장 {suggested}점 · 항목 최대 {max}점
            </span>
          </div>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="appeal-comment" className="font-label text-label-md text-on-surface">
            심사 의견
          </label>
          <input
            id="appeal-comment"
            name="comment"
            type="text"
            required
            defaultValue={comment}
            placeholder="판정 근거를 입력하세요"
            className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 transition-colors duration-state-change"
          />
        </div>
        <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="check_circle" className="text-[18px]" />
            심사 확정
          </Button>
        </footer>
      </DialogForm>
    </DialogFrame>
  );
}

"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";
import { RadioCard } from "@/components/ui/radio-card";

export type EvidenceReviewData = {
  student: string;
  title: string;
  area: string;
  suggested: number;
  file: { name: string; size: string };
  aiNote: string;
};

const example: EvidenceReviewData = {
  student: "김민준 2107",
  title: "TOEIC 성적표 (2회차)",
  area: "외국어 능력",
  suggested: 35,
  file: { name: "TOEIC_2회차.pdf", size: "1.1 MB" },
  aiNote: "총점 785점은 3구간(750–849)으로 35점이 권장됩니다.",
};

const decisions = [
  { value: "approve", label: "승인" },
  { value: "reject", label: "반려" },
  { value: "resubmit", label: "재제출 요청" },
];

export default function EvidenceReviewDialog() {
  const { student, title, area, suggested, file, aiNote } = useDialogData(example);
  const [decision, setDecision] = useState("approve");
  const [score, setScore] = useState(String(suggested));
  const decisionLabel = decisions.find(({ value }) => value === decision)!.label;

  return (
    <DialogFrame
      labelledBy="teacher-review-title"
      describedBy="teacher-review-desc"
      className="max-w-[760px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="teacher-review-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            교사 승인 · 반려
          </h1>
          <p
            id="teacher-review-desc"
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
        <div className="grid grid-cols-12 gap-gutter-md">
          <div className="col-span-6 rounded-md bg-surface-container-low p-gutter-md flex flex-col justify-between gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm min-w-0">
                <div className="w-9 h-9 rounded-sm bg-primary-soft text-primary flex items-center justify-center shrink-0">
                  <Icon name="description" className="text-[18px]" />
                </div>
                <div className="min-w-0">
                  <div className="font-title text-title-md text-on-surface truncate">
                    {file.name}
                  </div>
                  <div className="font-label text-label-md text-on-surface-variant tabular-nums">
                    {file.size} · 미리보기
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
            <div className="flex-1 min-h-[220px] flex flex-col items-center justify-center gap-gutter-sm p-gutter-md text-center">
              <Icon name="picture_as_pdf" className="text-[40px] text-primary" />
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-title text-title-md text-on-surface">
                  {title} 문서 미리보기
                </span>
              </div>
            </div>
          </div>
          <div className="col-span-6 flex flex-col gap-gutter-md">
            <div className="pb-gutter-md border-b border-outline-variant/40 grid grid-cols-2 gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface-variant">영역</span>
                <span className="font-title text-title-md text-on-surface">{area}</span>
              </div>
              <div className="flex flex-col gap-gutter-xs border-l border-outline-variant/40 pl-gutter-md">
                <span className="font-label text-label-md text-on-surface-variant">권장 점수</span>
                <span className="font-title text-title-md text-primary tabular-nums">
                  {suggested}
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="teacher-review-score"
                className="font-label text-label-md text-on-surface"
              >
                인정 점수
              </label>
              <input
                id="teacher-review-score"
                name="score"
                type="number"
                min={0}
                required={decision === "approve"}
                value={score}
                onChange={(event) => setScore(event.target.value)}
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 transition-colors duration-state-change"
              />
            </div>
            <div
              role="note"
              className="rounded-md bg-info-container p-gutter-md flex items-start gap-gutter-sm"
            >
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-info-container">
                  AI 심사 초안
                </span>
                <p className="font-body text-body-sm text-on-info-container text-pretty tabular-nums">
                  {aiNote}
                </p>
              </div>
            </div>
            <fieldset className="flex flex-col gap-gutter-xs">
              <legend className="font-label text-label-md text-on-surface mb-1">심사 판정</legend>
              <div className="grid grid-cols-3 gap-gutter-xs">
                {decisions.map(({ value, label }) => (
                  <RadioCard
                    key={value}
                    name="decision"
                    value={value}
                    label={label}
                    size="sm"
                    checked={value === decision}
                    onChange={() => setDecision(value)}
                  />
                ))}
              </div>
            </fieldset>
          </div>
        </div>
        <footer className="flex items-center justify-end gap-gutter-sm">
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="check_circle" className="text-[18px]" />
            <span className="font-label text-label-lg tabular-nums">
              {decision === "approve" ? `승인 · ${score || 0}점 인정` : decisionLabel}
            </span>
          </Button>
        </footer>
      </DialogForm>
    </DialogFrame>
  );
}

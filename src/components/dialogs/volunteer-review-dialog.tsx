"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";
import { RadioCard } from "@/components/ui/radio-card";

export type VolunteerReviewData = {
  student: string;
  activity: string;
  date: string;
  /** 신청한 시간 */
  requested: number;
  /** 그 전까지 인정받은 시간 */
  accumulated: number;
  /** 처음에 채워 둘 인정 시간과 사유 */
  hours: number;
  reason: string;
};

const DAILY_LIMIT = 8;

const example: VolunteerReviewData = {
  student: "이도윤 2115",
  activity: "지역아동센터 학습 멘토링",
  date: "2026.11.15",
  requested: 10,
  accumulated: 2,
  hours: 4,
  reason: "1일 최대 인정 시간(8시간) 기준에 따라 4시간으로 조정 승인",
};

export default function VolunteerReviewDialog() {
  const review = useDialogData(example);
  const [decision, setDecision] = useState("approve");
  const approving = decision === "approve";

  return (
    <DialogFrame
      labelledBy="vol-review-title"
      describedBy="vol-review-desc"
      className="max-w-[720px]"
    >
      <DialogHeader
        titleId="vol-review-title"
        title="봉사시간 심사"
        descriptionId="vol-review-desc"
        description={`${review.student} · ${review.activity}`}
      />
      <DialogForm className="flex flex-col gap-gutter-md">
        <div className="grid md:grid-cols-12 gap-gutter-md">
          <div className="md:col-span-6 rounded-md bg-surface-container-low p-gutter-md flex flex-col justify-between gap-gutter-md">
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
            <div className="max-md:hidden flex-1 min-h-[210px] flex flex-col items-center justify-center gap-gutter-sm p-gutter-md text-center">
              <Icon name="verified_user" className="text-[40px] text-primary" />
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-title text-title-md text-on-surface">
                  1365 자원봉사포털 확인서
                </span>
                <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                  {review.date} · 신청 {review.requested}시간 (기존 누적 {review.accumulated}시간)
                </span>
              </div>
            </div>
          </div>
          <div className="md:col-span-6 flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="vol-review-hours"
                className="font-label text-label-md text-on-surface"
              >
                인정 시간 조정
              </label>
              <input
                id="vol-review-hours"
                name="hours"
                type="number"
                min={1}
                max={DAILY_LIMIT}
                required={approving}
                disabled={!approving}
                defaultValue={review.hours}
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            {review.requested > DAILY_LIMIT ? (
              <div
                role="alert"
                className="rounded-md bg-warning-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm"
              >
                <p className="font-body text-body-sm text-on-warning-container text-pretty tabular-nums">
                  1일 인정 상한({DAILY_LIMIT}시간)을 넘습니다
                </p>
              </div>
            ) : null}
            <fieldset className="flex flex-col gap-gutter-xs">
              <legend className="font-label text-label-md text-on-surface mb-1">심사 판정</legend>
              <div className="grid grid-cols-2 gap-gutter-sm">
                <RadioCard
                  name="decision"
                  value="approve"
                  label="승인"
                  checked={approving}
                  onChange={() => setDecision("approve")}
                />
                <RadioCard
                  name="decision"
                  value="reject"
                  label="반려"
                  checked={!approving}
                  onChange={() => setDecision("reject")}
                />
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
                name="reason"
                type="text"
                required={!approving}
                defaultValue={review.reason}
                placeholder={approving ? "선택 입력" : "반려 사유를 적어 주세요"}
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="check_circle" className="text-[18px]" />
            {approving ? "승인" : "반려"}
          </Button>
        </DialogFooter>
      </DialogForm>
    </DialogFrame>
  );
}

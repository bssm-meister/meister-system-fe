"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { adminApi, ApiError } from "@/lib/api";
import type { PromotionStudentReviewInput } from "@/lib/api/endpoints/admin";

type EnrollmentStatus = PromotionStudentReviewInput["enrollment_status"];

const statusOptions: Array<{ value: EnrollmentStatus; label: string }> = [
  { value: "ENROLLED", label: "재학" },
  { value: "LEAVE", label: "휴학" },
  { value: "DROPOUT", label: "자퇴" },
  { value: "TRANSFERRED_OUT", label: "전출" },
  { value: "GRADUATED", label: "졸업" },
];

export type PromotionDetailDialogData = {
  studentId?: number | null;
  rosterToken?: string;
  name: string;
  code: string;
  previousClass?: string;
  nextClass?: string;
  verdict?: string;
  memo?: string;
  onSaved?: () => void;
};

const fallbackData: PromotionDetailDialogData = {
  name: "학생",
  code: "-",
  verdict: "ENROLLED",
};

function resolveInitialStatus(verdict?: string): EnrollmentStatus {
  const normalized = (verdict ?? "").toUpperCase();
  const matched = statusOptions.find(
    (option) => option.value === normalized || option.label === verdict,
  );
  if (matched) return matched.value;
  if (normalized.includes("TRANSFER") || verdict === "전출") return "TRANSFERRED_OUT";
  if (normalized.includes("LEAVE") || verdict === "휴학") return "LEAVE";
  if (normalized.includes("DROP") || verdict === "자퇴") return "DROPOUT";
  if (normalized.includes("GRAD") || verdict === "졸업") return "GRADUATED";
  return "ENROLLED";
}

export default function PromotionDetailDialog() {
  const data = useDialogData<PromotionDetailDialogData>(fallbackData);
  const { close } = useDialog();

  const [status, setStatus] = useState<EnrollmentStatus>(() =>
    resolveInitialStatus(data.verdict),
  );
  const [reason, setReason] = useState<string>(data.memo ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const initialIndex = Math.max(
    0,
    statusOptions.findIndex((option) => option.value === status),
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    setError(null);

    if (!data.studentId || !data.rosterToken) {
      setError("학생 식별자 또는 반편성 토큰(roster_token)이 없어 저장할 수 없습니다.");
      return;
    }

    setIsSaving(true);
    try {
      await adminApi.reviewPromotionStudent(data.studentId, {
        roster_token: data.rosterToken,
        enrollment_status: status,
        reason: reason.trim() || null,
      });
      data.onSaved?.();
      close();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "학적 변동 검수 저장 중 오류가 발생했습니다.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="promo-review-title"
      describedBy="promo-review-desc"
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="promo-review-title"
        title="진급 변동자 상세 검수"
        descriptionId="promo-review-desc"
        description="학생의 학적 상태와 변동 사유를 검수해 기록합니다"
      />
      <form
        aria-busy={isSaving}
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-gutter-md"
      >
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
          >
            <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
            <span className="min-w-0 break-words">{error}</span>
          </div>
        ) : null}
        <fieldset disabled={isSaving} className="contents">
          <div className="rounded-md bg-surface-container-lowest border border-outline-variant/40 px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-sm min-w-0">
              <div className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-label-md shrink-0">
                {data.name[0] ?? "학"}
              </div>
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-gutter-xs">
                  <span className="font-title text-title-md text-on-surface truncate">
                    {data.name}
                  </span>
                  <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                    {data.code}
                  </span>
                </div>
                <span className="font-label text-label-md text-on-surface-variant truncate">
                  {data.previousClass ? `기존 ${data.previousClass}` : "기존 학적 없음"}
                  {data.nextClass ? ` → ${data.nextClass}` : ""}
                </span>
              </div>
            </div>
            <Badge tone="warning" className="shrink-0 whitespace-nowrap">
              검수 필요
            </Badge>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">학적 상태</span>
            <SegmentedControl
              label="학적 상태"
              defaultIndex={initialIndex}
              items={statusOptions.map((option) => ({ label: option.label }))}
              onChange={(idx) => setStatus(statusOptions[idx]?.value ?? "ENROLLED")}
            />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="promo-memo" className="font-label text-label-md text-on-surface">
              변동 사유 (최대 255자)
            </label>
            <textarea
              id="promo-memo"
              rows={3}
              maxLength={255}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
              placeholder="확인한 학적 변동 사유를 적어 주세요"
            />
          </div>
          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
              <Icon name="check_circle" className="text-[18px]" />
              {isSaving ? "저장 중..." : "저장"}
            </Button>
          </DialogFooter>
        </fieldset>
      </form>
    </DialogFrame>
  );
}

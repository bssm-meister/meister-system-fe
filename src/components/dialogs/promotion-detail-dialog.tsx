"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";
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
  studentId: number;
  rosterToken: string;
  name: string;
  previousClass: string;
  nextClass: string;
  /** 명단에서 읽은 변동 상태 */
  status: string;
  needsReview: boolean;
  onSaved?: () => void;
};

/** 전입생은 새 학년도에 재학 상태가 된다. 이름이 비슷한 전출과 헷갈리면 안 된다. */
function resolveInitialStatus(status: string): EnrollmentStatus {
  const code = status.toUpperCase();
  return statusOptions.find((option) => option.value === code)?.value ?? "ENROLLED";
}

export default function PromotionDetailDialog() {
  const data = useDialogData<PromotionDetailDialogData>({
    studentId: 0,
    rosterToken: "",
    name: "",
    previousClass: "",
    nextClass: "",
    status: "ENROLLED",
    needsReview: false,
  });
  const { close } = useDialog();

  const [status, setStatus] = useState<EnrollmentStatus>(() => resolveInitialStatus(data.status));
  const [reason, setReason] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    setError(null);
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
      setError(err instanceof ApiError ? err.message : "검수 결과를 저장하지 못했습니다.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="promo-review-title"
      describedBy="promo-review-desc"
      busy={isSaving}
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="promo-review-title"
        title="변동자 검수"
        descriptionId="promo-review-desc"
        description="학생의 학적 상태와 바뀐 이유를 확인해 기록합니다"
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
                <span className="font-title text-title-md text-on-surface truncate">
                  {data.name}
                </span>
                <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                  {data.previousClass} → {data.nextClass}
                </span>
              </div>
            </div>
            {data.needsReview ? (
              <Badge tone="warning" className="shrink-0 whitespace-nowrap">
                검수 필요
              </Badge>
            ) : null}
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="promo-status" className="font-label text-label-md text-on-surface">
              새 학년도의 학적 상태
            </label>
            <select
              id="promo-status"
              value={status}
              onChange={(event) => setStatus(event.target.value as EnrollmentStatus)}
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            >
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="promo-memo" className="font-label text-label-md text-on-surface">
              바뀐 이유 (선택, 255자까지)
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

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
  newGrade?: number | null;
  newClass?: number | null;
  newNumber?: number | null;
  /** 명단에서 읽은 변동 상태 */
  status: string;
  needsReview: boolean;
  onSaved?: () => void;
};

/** 전입생은 새 학년도에 재학 상태가 된다. 이름이 비슷한 전출과 헷갈리면 안 된다. */
function resolveInitialStatus(status: string): EnrollmentStatus {
  const code = status.toUpperCase();
  if (code === "NORMAL_PROMOTED" || code === "REPEATER" || code === "TRANSFER_IN" || code === "TRANSFERRED_IN") {
    return "ENROLLED";
  }
  return statusOptions.find((option) => option.value === code)?.value ?? "ENROLLED";
}

const inputClass =
  "w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20";

export default function PromotionDetailDialog() {
  const data = useDialogData<PromotionDetailDialogData>({
    studentId: 0,
    rosterToken: "",
    name: "",
    previousClass: "",
    nextClass: "",
    newGrade: null,
    newClass: null,
    newNumber: null,
    status: "ENROLLED",
    needsReview: false,
  });
  const { close } = useDialog();

  const [status, setStatus] = useState<EnrollmentStatus>(() => resolveInitialStatus(data.status));
  const [nextGrade, setNextGrade] = useState(data.newGrade != null ? String(data.newGrade) : "");
  const [nextClass, setNextClass] = useState(data.newClass != null ? String(data.newClass) : "");
  const [nextNumber, setNextNumber] = useState(data.newNumber != null ? String(data.newNumber) : "");
  const [reason, setReason] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEnrolled = status === "ENROLLED";

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    setError(null);

    let placementPayload: { next_grade?: number; next_class?: number; next_number?: number } = {};
    if (isEnrolled) {
      const hasAny =
        nextGrade.trim() !== "" || nextClass.trim() !== "" || nextNumber.trim() !== "";
      if (hasAny) {
        const g = Number(nextGrade);
        const c = Number(nextClass);
        const n = Number(nextNumber);
        if (!Number.isInteger(g) || g < 1 || g > 3) {
          setError("새 학년을 1~3으로 입력해 주세요.");
          return;
        }
        if (!Number.isInteger(c) || c < 1 || c > 127) {
          setError("새 반을 1~127 사이 숫자로 입력해 주세요.");
          return;
        }
        if (!Number.isInteger(n) || n < 1 || n > 127) {
          setError("새 번호를 1~127 사이 숫자로 입력해 주세요.");
          return;
        }
        placementPayload = { next_grade: g, next_class: c, next_number: n };
      }
    }

    setIsSaving(true);
    try {
      await adminApi.reviewPromotionStudent(data.studentId, {
        roster_token: data.rosterToken,
        enrollment_status: status,
        reason: reason.trim() || null,
        ...placementPayload,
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
        title="변동자 검수 · 반편성 수정"
        descriptionId="promo-review-desc"
        description="학생의 학적 상태와 새 학년·반·번호를 확인해 수정합니다"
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
              className={inputClass}
            >
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          {isEnrolled ? (
            <div className="grid grid-cols-3 gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="promo-next-grade" className="font-label text-label-md text-on-surface">
                  새 학년
                </label>
                <input
                  id="promo-next-grade"
                  type="number"
                  min={1}
                  max={3}
                  value={nextGrade}
                  onChange={(e) => setNextGrade(e.target.value)}
                  placeholder="학년"
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="promo-next-class" className="font-label text-label-md text-on-surface">
                  새 반
                </label>
                <input
                  id="promo-next-class"
                  type="number"
                  min={1}
                  max={127}
                  value={nextClass}
                  onChange={(e) => setNextClass(e.target.value)}
                  placeholder="반"
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="promo-next-number" className="font-label text-label-md text-on-surface">
                  새 번호
                </label>
                <input
                  id="promo-next-number"
                  type="number"
                  min={1}
                  max={127}
                  value={nextNumber}
                  onChange={(e) => setNextNumber(e.target.value)}
                  placeholder="번호"
                  className={inputClass}
                />
              </div>
            </div>
          ) : null}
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

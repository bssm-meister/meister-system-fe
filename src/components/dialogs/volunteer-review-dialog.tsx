"use client";

import { useState } from "react";
import { formatHours, formatKstDate } from "@/lib/certification";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";
import {
  appliedHours,
  planHours,
  planPeriod,
  recordId,
  recordPlace,
} from "@/app/student/volunteer/volunteer-activity";
import { Field, fieldClass, FormError } from "@/app/teacher/form-parts";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { RadioCard } from "@/components/ui/radio-card";
import {
  ApiError,
  downloadWithTicket,
  isOptimisticLockConflict,
  parseNormalizedNumber,
  useAcademicYear,
  volunteerApi,
} from "@/lib/api";
import type { VolunteerPlanView, VolunteerRecordView } from "@/lib/api/endpoints/volunteer";
import { cn } from "@/lib/cn";
import { notifyDataChanged } from "@/lib/data-events";

export type VolunteerReviewData = {
  target:
    | { kind: "record"; record: VolunteerRecordView }
    | { kind: "plan"; plan: VolunteerPlanView };
  /** 이름과 학번 */
  student: string;
  /** 지금까지 인정받은 시간. 불러오지 못했으면 null */
  accumulated: number | null;
  /** 심사를 마쳤을 때 연 화면에 알릴 말을 넘긴다. */
  onDone: (message: string) => void;
};

export default function VolunteerReviewDialog() {
  const data = useDialogData<VolunteerReviewData | null>(null);
  return data ? <ReviewDialog {...data} /> : null;
}

function ReviewDialog({ target, student, accumulated, onDone }: VolunteerReviewData) {
  const { close } = useDialog();
  const { year } = useAcademicYear();
  const criteria = useKeyedLoad(`volunteer-criteria:${year}`, () =>
    volunteerApi.getCriteria({ year }),
  );

  const record = target.kind === "record" ? target.record : null;
  const activity = target.kind === "record" ? target.record : target.plan;
  const requested = target.kind === "record" ? appliedHours(target.record) : planHours(target.plan);
  const content = (
    target.kind === "record"
      ? [target.record.activity_content, target.record.content]
      : [target.plan.plan_content, target.plan.content]
  ).find((text): text is string => typeof text === "string" && text.trim() !== "");

  const [approving, setApproving] = useState(true);
  const [hours, setHours] = useState(requested === null ? "" : String(requested));
  const [comment, setComment] = useState("");
  const [isHoliday, setIsHoliday] = useState(false);
  const [hasNoClasses, setHasNoClasses] = useState(false);
  const [specialReason, setSpecialReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isConflict, setIsConflict] = useState(false);

  const caps = criteria.data;
  const kindLabel = record ? "봉사 실적" : "봉사 계획서";

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isSubmitting) return;
    const value = parseNormalizedNumber(hours);
    const trimmed = comment.trim();
    setIsConflict(false);
    if (!approving && !trimmed) {
      setError("학생이 이유를 알 수 있도록 반려 사유를 적어 주세요.");
      return;
    }
    if (record && approving && (!(value > 0) || !Number.isInteger(value * 2))) {
      setError("인정 시간은 0.5시간 단위로 0보다 크게 입력해 주세요.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const status = approving ? "APPROVED" : "REJECTED";
      if (target.kind === "record") {
        await volunteerApi.reviewRecord(recordId(target.record), {
          status,
          version: target.record.version,
          ...(approving ? { approved_hours: value } : {}),
          review_comment: trimmed || null,
          verified_is_holiday: isHoliday,
          verified_has_no_classes: hasNoClasses,
          verified_special_reason: specialReason.trim() || null,
        });
      } else {
        await volunteerApi.reviewPlan(target.plan.plan_id, {
          status,
          version: target.plan.version,
          review_comment: trimmed || null,
        });
      }
      notifyDataChanged("volunteer");
      const what = `${student} 학생의 ‘${activity.title}’`;
      onDone(
        !approving
          ? `${what} ${kindLabel} 신청을 반려했습니다.`
          : record
            ? `${what} 활동을 ${value}시간으로 인정했습니다.`
            : `${what} 계획을 승인했습니다.`,
      );
      close();
    } catch (err) {
      setIsConflict(isOptimisticLockConflict(err));
      setError(
        err instanceof ApiError
          ? err.message
          : "심사 결과를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="vol-review-title"
      describedBy="vol-review-desc"
      busy={isSubmitting}
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="vol-review-title"
        title={`${kindLabel} 심사`}
        descriptionId="vol-review-desc"
        description={`${student} · ${activity.title}`}
      />
      <form
        aria-busy={isSubmitting}
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-gutter-md"
      >
        {error ? (
          <FormError message={error}>
            {isConflict ? (
              <Button
                variant="secondary"
                size="sm"
                label="md"
                onClick={() => {
                  notifyDataChanged("volunteer");
                  close();
                }}
              >
                닫고 목록 새로고침
              </Button>
            ) : null}
          </FormError>
        ) : null}
        <fieldset disabled={isSubmitting} className="contents">
          <dl className="rounded-md bg-surface-container-lowest p-gutter-md grid grid-cols-2 gap-gutter-sm">
            <Fact label={record ? "활동일" : "활동 기간"}>
              {target.kind === "record"
                ? formatKstDate(target.record.activity_date)
                : planPeriod(target.plan)}
            </Fact>
            <Fact label={record ? "장소" : "기관"}>
              {(target.kind === "record" ? recordPlace(target.record) : target.plan.organization) ||
                "—"}
            </Fact>
            <Fact label={record ? "신청 시간" : "예정 시간"}>{formatHours(requested)}</Fact>
            <Fact label="지금까지 인정된 시간">{formatHours(accumulated)}</Fact>
            <Fact label={record ? "활동 내용" : "계획 내용"} className="col-span-2">
              {content ?? "적은 내용이 없습니다."}
            </Fact>
          </dl>
          {record ? <Certificate record={record} /> : null}

          <fieldset className="flex flex-col gap-gutter-xs">
            <legend className="font-label text-label-md text-on-surface mb-1">심사 판정</legend>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <RadioCard
                name="decision"
                value="approve"
                label="승인"
                checked={approving}
                onChange={() => setApproving(true)}
              />
              <RadioCard
                name="decision"
                value="reject"
                label="반려"
                checked={!approving}
                onChange={() => setApproving(false)}
              />
            </div>
          </fieldset>

          {record && approving ? (
            <>
              <Field label="인정 시간 (필수, 0.5시간 단위)" htmlFor="vol-review-hours">
                <input
                  id="vol-review-hours"
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  min={0.5}
                  required
                  value={hours}
                  onChange={(event) => setHours(event.target.value)}
                  className={cn(fieldClass, "tabular-nums")}
                />
                {caps ? (
                  <p className="font-body text-body-sm text-on-surface-variant text-pretty tabular-nums">
                    하루에 평일 {caps.weekday_daily_cap_hours}시간, 예외 사유가 있는 평일{" "}
                    {caps.weekday_max_special_cap_hours}시간, 휴일 {caps.holiday_daily_cap_hours}
                    시간까지 인정됩니다.
                  </p>
                ) : null}
              </Field>
              <fieldset className="flex flex-col gap-gutter-xs">
                <legend className="font-label text-label-md text-on-surface">
                  평일 한도를 넘길 때 확인할 것
                </legend>
                <div className="flex flex-wrap items-center gap-x-gutter-lg">
                  <CheckLabel checked={isHoliday} onChange={setIsHoliday}>
                    활동일이 휴일임
                  </CheckLabel>
                  <CheckLabel checked={hasNoClasses} onChange={setHasNoClasses}>
                    활동일에 수업이 없었음
                  </CheckLabel>
                </div>
                <input
                  type="text"
                  aria-label="그 밖의 예외 사유"
                  value={specialReason}
                  onChange={(event) => setSpecialReason(event.target.value)}
                  placeholder="그 밖의 예외 사유 (선택)"
                  className={fieldClass}
                />
              </fieldset>
            </>
          ) : null}

          <Field
            label={approving ? "심사 의견 (선택)" : "반려 사유 (필수)"}
            htmlFor="vol-review-comment"
          >
            <textarea
              id="vol-review-comment"
              rows={2}
              required={!approving}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder={
                approving ? "학생에게 전할 말을 적어 주세요." : "무엇이 부족한지 학생에게 알려 주세요."
              }
              className={fieldClass}
            />
          </Field>
        </fieldset>
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button size="md" pill type="submit" disabled={isSubmitting} className="gap-gutter-sm">
            <Icon name="check_circle" className="text-[18px]" />
            {isSubmitting ? "저장 중..." : approving ? "승인" : "반려"}
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

function Fact({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex flex-col min-w-0", className)}>
      <dt className="font-label text-label-md text-on-surface-variant">{label}</dt>
      <dd className="font-body text-body-md text-on-surface tabular-nums whitespace-pre-wrap break-words">
        {children}
      </dd>
    </div>
  );
}

function CheckLabel({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="inline-flex items-center gap-gutter-xs min-h-10 font-body text-body-md text-on-surface cursor-pointer">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="rounded-xs border-outline-variant text-primary focus:ring-primary"
      />
      {children}
    </label>
  );
}

function Certificate({ record }: { record: VolunteerRecordView }) {
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDownload() {
    if (isDownloading) return;
    setIsDownloading(true);
    setError(null);
    try {
      await downloadWithTicket(
        () => volunteerApi.issueRecordDownloadTicket(recordId(record)),
        `${record.title} 확인서`,
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "확인서를 내려받지 못했습니다.");
    } finally {
      setIsDownloading(false);
    }
  }

  if (!record.attachment_path) {
    return (
      <p className="font-body text-body-sm text-on-surface-variant">첨부한 확인서가 없습니다.</p>
    );
  }
  return (
    <>
      {error ? <FormError message={error} /> : null}
      <Button
        variant="secondary"
        size="compact"
        disabled={isDownloading}
        onClick={() => void handleDownload()}
        className="self-start gap-gutter-xs"
      >
        <Icon name="download" className="text-[18px] text-primary" />
        {isDownloading ? "받는 중..." : "확인서 받기"}
      </Button>
    </>
  );
}

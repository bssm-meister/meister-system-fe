"use client";

import { useState } from "react";
import { appliedHours, recordId } from "@/app/student/volunteer/volunteer-activity";
import { Field, fieldClass, FormError } from "@/app/teacher/form-parts";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ApiError, isOptimisticLockConflict, parseNormalizedNumber, volunteerApi } from "@/lib/api";
import type {
  VolunteerRecordUpdateInput,
  VolunteerRecordView,
} from "@/lib/api/endpoints/volunteer";
import { formatHours, formatKstDate } from "@/lib/certification";
import { cn } from "@/lib/cn";
import { notifyDataChanged } from "@/lib/data-events";

export type VolunteerEditData = {
  record: VolunteerRecordView;
  /** 이름과 학번 */
  student: string;
  /** 저장했을 때 연 화면에 알릴 말을 넘긴다. */
  onDone: (message: string) => void;
};

export default function VolunteerEditDialog() {
  const data = useDialogData<VolunteerEditData | null>(null);
  return data ? <EditDialog {...data} /> : null;
}

/** 승인된 봉사 실적을 승인 상태 그대로 고친다. 관리자만 연다. */
function EditDialog({ record, student, onDone }: VolunteerEditData) {
  const { close } = useDialog();
  const applied = appliedHours(record);
  const saved = {
    title: record.title,
    organization: record.organization ?? "",
    hours: Number(record.approved_hours ?? applied ?? 0),
    content: typeof record.activity_content === "string" ? record.activity_content : "",
    comment: record.review_comment ?? "",
  };

  const [title, setTitle] = useState(saved.title);
  const [organization, setOrganization] = useState(saved.organization);
  const [hours, setHours] = useState(String(saved.hours));
  const [content, setContent] = useState(saved.content);
  const [comment, setComment] = useState(saved.comment);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isConflict, setIsConflict] = useState(false);

  /** 바꾼 값만 담는다. 잘못된 값이 있으면 알릴 말을 돌려준다. */
  function readChanges(): VolunteerRecordUpdateInput | string {
    const next = {
      title: title.trim(),
      organization: organization.trim(),
      hours: parseNormalizedNumber(hours),
      content: content.trim(),
      comment: comment.trim(),
    };
    if (!next.title) return "활동명을 입력해 주세요.";
    if (!next.organization) return "활동 기관을 입력해 주세요.";
    if (!(next.hours > 0) || !Number.isInteger(next.hours * 2)) {
      return "인정 시간은 0.5시간 단위로 0보다 크게 입력해 주세요.";
    }
    if (!next.content && saved.content.trim()) return "활동 내용은 비울 수 없습니다.";

    const changes: VolunteerRecordUpdateInput = { version: record.version };
    if (next.title !== saved.title.trim()) changes.title = next.title;
    if (next.organization !== saved.organization.trim()) changes.organization = next.organization;
    if (next.hours !== saved.hours) changes.approved_hours = next.hours;
    if (next.content !== saved.content.trim()) changes.activity_content = next.content;
    if (next.comment !== saved.comment.trim()) changes.review_comment = next.comment || null;
    return Object.keys(changes).length > 1 ? changes : "바꾼 내용이 없습니다.";
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isSubmitting) return;
    setIsConflict(false);
    const changes = readChanges();
    if (typeof changes === "string") {
      setError(changes);
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await volunteerApi.updateRecord(recordId(record), changes);
      notifyDataChanged("volunteer");
      onDone(`${student} 학생의 ‘${changes.title ?? record.title}’ 봉사 실적을 정정했습니다.`);
      close();
    } catch (err) {
      setIsConflict(isOptimisticLockConflict(err));
      setError(
        err instanceof ApiError
          ? err.message
          : "정정한 내용을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="vol-edit-title"
      describedBy="vol-edit-desc"
      busy={isSubmitting}
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="vol-edit-title"
        title="승인된 봉사 실적 정정"
        descriptionId="vol-edit-desc"
        description={`${student} · ${formatKstDate(record.activity_date)} · 신청 ${formatHours(applied)}`}
      />
      <form
        aria-busy={isSubmitting}
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-gutter-md"
      >
        <p
          role="note"
          className="rounded-md bg-warning-container text-on-warning-container px-gutter-md py-gutter-sm font-body text-body-sm text-pretty"
        >
          승인된 상태를 유지한 채 내용만 고칩니다. 고치기 전과 후의 내용이 감사 로그에 남습니다.
        </p>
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
          <Field label="활동명 (필수)" htmlFor="vol-edit-activity">
            <input
              id="vol-edit-activity"
              type="text"
              required
              maxLength={150}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className={fieldClass}
            />
          </Field>
          <div className="grid sm:grid-cols-2 gap-gutter-md">
            <Field label="활동 기관 (필수)" htmlFor="vol-edit-org">
              <input
                id="vol-edit-org"
                type="text"
                required
                maxLength={150}
                value={organization}
                onChange={(event) => setOrganization(event.target.value)}
                className={fieldClass}
              />
            </Field>
            <Field label="인정 시간 (필수, 0.5시간 단위)" htmlFor="vol-edit-hours">
              <input
                id="vol-edit-hours"
                type="number"
                inputMode="decimal"
                step="0.5"
                min={0.5}
                max={999.5}
                required
                value={hours}
                onChange={(event) => setHours(event.target.value)}
                className={cn(fieldClass, "tabular-nums")}
              />
            </Field>
          </div>
          <Field label="활동 내용" htmlFor="vol-edit-content">
            <textarea
              id="vol-edit-content"
              rows={2}
              maxLength={1000}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              className={fieldClass}
            />
          </Field>
          <Field label="정정 사유 또는 심사 의견 (선택)" htmlFor="vol-edit-comment">
            <input
              id="vol-edit-comment"
              type="text"
              maxLength={500}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="예: 시간을 잘못 적어 정정"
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
            {isSubmitting ? "저장 중..." : "정정 저장"}
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

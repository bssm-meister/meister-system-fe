"use client";

import { useState } from "react";
import { Field, fieldClass, FormError } from "@/app/teacher/form-parts";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import {
  ApiError,
  isOptimisticLockConflict,
  parseNormalizedNumber,
  pointsApi,
  todayKstIso,
} from "@/lib/api";
import type { PointView } from "@/lib/api/endpoints/points";
import { cn } from "@/lib/cn";
import { notifyDataChanged } from "@/lib/data-events";
import { pointLabel, pointTextClass, pointTone } from "@/lib/points";

export type PointsEditData = {
  record: PointView;
  /** 이름과 학번 */
  student: string;
};

export default function PointsEditDialog() {
  const data = useDialogData<PointsEditData | null>(null);
  return data ? <EditDialog {...data} /> : null;
}

function EditDialog({ record, student }: PointsEditData) {
  const { close } = useDialog();
  const { type } = record;
  const [points, setPoints] = useState(String(Math.abs(record.points)));
  const [occurredAt, setOccurredAt] = useState(record.occurred_at.slice(0, 10));
  const [reason, setReason] = useState(record.reason ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isConflict, setIsConflict] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isSubmitting) return;
    const value = parseNormalizedNumber(points);
    const trimmedReason = reason.trim();
    const problem = !(value > 0)
      ? "점수를 0보다 큰 숫자로 입력해 주세요."
      : !occurredAt
        ? "발생일을 입력해 주세요."
        : occurredAt > todayKstIso()
          ? "발생일은 오늘보다 늦을 수 없습니다."
          : !trimmedReason
            ? "부여 사유를 입력해 주세요."
            : null;
    setError(problem);
    setIsConflict(false);
    if (problem) return;

    setIsSubmitting(true);
    try {
      await pointsApi.update(record.point_id, {
        version: record.version,
        // 화면에서는 크기만 입력받고 벌점은 음수로 보낸다.
        points: type === "MERIT" ? value : -value,
        reason: trimmedReason,
        occurred_at: occurredAt,
      });
      notifyDataChanged("points");
      close();
    } catch (err) {
      setIsConflict(isOptimisticLockConflict(err));
      setError(
        err instanceof ApiError
          ? err.message
          : "상벌점을 수정하지 못했습니다. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="points-edit-title"
      describedBy="points-edit-desc"
      busy={isSubmitting}
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="points-edit-title"
        title={`${pointLabel[type]} 수정`}
        descriptionId="points-edit-desc"
        description={`${student} 학생에게 부여한 기록의 점수와 발생일, 사유를 고칩니다.`}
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
                  notifyDataChanged("points");
                  close();
                }}
              >
                닫고 목록 새로고침
              </Button>
            ) : null}
          </FormError>
        ) : null}
        <fieldset disabled={isSubmitting} className="contents">
          <div className="rounded-md bg-surface-container-lowest border border-outline-variant/40 px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md">
            <div className="flex flex-col min-w-0">
              <span className="font-label text-label-md text-on-surface-variant">생활규정 항목</span>
              <span className="font-title text-title-md text-on-surface">
                {record.rule_name ?? "항목 이름 없음"}
              </span>
            </div>
            <Badge tone={pointTone[type]}>{pointLabel[type]}</Badge>
          </div>
          <div className="grid grid-cols-2 gap-gutter-md">
            <Field label={`${pointLabel[type]} 점수 (필수)`} htmlFor="edit-points">
              <input
                id="edit-points"
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                required
                value={points}
                onChange={(event) => setPoints(event.target.value)}
                className={cn(fieldClass, "font-title text-title-md tabular-nums", pointTextClass[type])}
              />
            </Field>
            <Field label="발생일 (필수)" htmlFor="edit-date">
              <input
                id="edit-date"
                type="date"
                required
                max={todayKstIso()}
                value={occurredAt}
                onChange={(event) => setOccurredAt(event.target.value)}
                className={cn(fieldClass, "tabular-nums")}
              />
            </Field>
          </div>
          <Field label="부여 사유 (필수)" htmlFor="edit-reason">
            <textarea
              id="edit-reason"
              required
              rows={2}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className={fieldClass}
            />
          </Field>
        </fieldset>
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button size="md" pill type="submit" disabled={isSubmitting} className="gap-gutter-sm">
            <Icon name="edit" className="text-[18px]" />
            {isSubmitting ? "저장 중..." : "저장"}
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

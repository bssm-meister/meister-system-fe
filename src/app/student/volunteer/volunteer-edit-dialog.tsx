"use client";

import { useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { Button } from "@/components/ui/button";
import { ApiError, isOptimisticLockConflict, volunteerApi } from "@/lib/api";
import type { VolunteerPlanView, VolunteerRecordView } from "@/lib/api/endpoints/volunteer";
import { notifyDataChanged } from "@/lib/data-events";
import { appliedHours, planHours, recordId } from "./volunteer-activity";

export type VolunteerEditTarget =
  | { kind: "record"; record: VolunteerRecordView }
  | { kind: "plan"; plan: VolunteerPlanView };

const inputClass =
  "w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20";

type VolunteerEditDialogProps = { target: VolunteerEditTarget; onClose: () => void };

/** 아직 승인되지 않은 봉사활동 신청이나 사전 계획서를 고친다. */
export function VolunteerEditDialog({ target, onClose }: VolunteerEditDialogProps) {
  const isRecord = target.kind === "record";
  const source = isRecord ? target.record : target.plan;
  const [title, setTitle] = useState(source.title);
  const [organization, setOrganization] = useState(source.organization);
  const [hours, setHours] = useState(
    String((isRecord ? appliedHours(target.record) : planHours(target.plan)) ?? ""),
  );
  const [content, setContent] = useState(
    isRecord
      ? String(target.record.activity_content ?? "")
      : (target.plan.plan_content ?? target.plan.content ?? ""),
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isOutdated, setIsOutdated] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isSaving || isOutdated) return;
    const common = {
      version: source.version,
      title: title.trim(),
      organization: organization.trim(),
    };
    const trimmedContent = content.trim();
    if (!common.title || !common.organization || !trimmedContent) {
      setError("활동명, 기관명, 내용을 모두 입력해 주세요.");
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      if (target.kind === "record") {
        await volunteerApi.updateRecord(recordId(target.record), {
          ...common,
          applied_hours: Number(hours),
          activity_content: trimmedContent,
        });
      } else {
        await volunteerApi.updatePlan(target.plan.plan_id, {
          ...common,
          estimated_hours: Number(hours),
          plan_content: trimmedContent,
        });
      }
      notifyDataChanged("volunteer");
      onClose();
    } catch (err) {
      if (isOptimisticLockConflict(err)) {
        setIsOutdated(true);
        setError(
          "그 사이 이 신청의 내용이나 상태가 바뀌어 저장하지 못했습니다. 창을 닫고 최신 내용을 확인해 주세요.",
        );
        notifyDataChanged("volunteer");
      } else {
        setError(err instanceof ApiError ? err.message : "수정한 내용을 저장하지 못했습니다.");
      }
      setIsSaving(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="vol-edit-title"
      busy={isSaving}
      onClose={onClose}
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="vol-edit-title"
        title={isRecord ? "봉사활동 신청 수정" : "사전 계획서 수정"}
      />
      <form aria-busy={isSaving} onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
        {error ? (
          <p
            role="alert"
            className="px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
          >
            {error}
          </p>
        ) : null}
        <fieldset disabled={isSaving} className="contents">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="vol-edit-name" className="font-label text-label-md text-on-surface">
              활동명
            </label>
            <input
              id="vol-edit-name"
              type="text"
              required
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className={inputClass}
            />
          </div>
          <div className="grid md:grid-cols-3 gap-gutter-md">
            <div className="md:col-span-2 flex flex-col gap-gutter-xs">
              <label htmlFor="vol-edit-org" className="font-label text-label-md text-on-surface">
                기관명
              </label>
              <input
                id="vol-edit-org"
                type="text"
                required
                value={organization}
                onChange={(event) => setOrganization(event.target.value)}
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="vol-edit-hours" className="font-label text-label-md text-on-surface">
                {isRecord ? "신청 시간" : "예정 시간"}
              </label>
              <input
                id="vol-edit-hours"
                type="number"
                inputMode="decimal"
                step="0.5"
                min="0.5"
                max="999.5"
                required
                value={hours}
                onChange={(event) => setHours(event.target.value)}
                className={`${inputClass} tabular-nums`}
              />
            </div>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="vol-edit-content" className="font-label text-label-md text-on-surface">
              {isRecord ? "활동 내용" : "계획 내용"}
            </label>
            <textarea
              id="vol-edit-content"
              rows={3}
              required
              value={content}
              onChange={(event) => setContent(event.target.value)}
              className={`${inputClass} resize-none`}
            />
          </div>
        </fieldset>
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
            {isOutdated ? "닫기" : "취소"}
          </Button>
          <Button size="md" pill type="submit" disabled={isSaving || isOutdated}>
            {isSaving ? "저장 중..." : "저장"}
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

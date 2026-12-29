"use client";

import { useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ApiError, isOptimisticLockConflict, volunteerApi } from "@/lib/api";

export type VolunteerEditData = {
  recordId: number;
  version: number;
  student: string;
  title: string;
  organization: string;
  date: string;
  appliedHours: number;
  approvedHours: number;
  activityContent: string;
  reviewComment: string;
  isDisciplinary?: boolean;
  onSaved?: () => void;
  onConflict?: () => void;
};

const example: VolunteerEditData = {
  recordId: 0,
  version: 1,
  student: "학생",
  title: "봉사활동",
  organization: "",
  date: "",
  appliedHours: 1,
  approvedHours: 1,
  activityContent: "",
  reviewComment: "",
};

export default function VolunteerEditDialog() {
  const { close } = useDialog();
  const data = useDialogData<VolunteerEditData>(example);
  const [title, setTitle] = useState(data.title);
  const [organization, setOrganization] = useState(data.organization);
  const [approvedHours, setApprovedHours] = useState(String(data.approvedHours));
  const [activityContent, setActivityContent] = useState(data.activityContent);
  const [reviewComment, setReviewComment] = useState(data.reviewComment);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isConflict, setIsConflict] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    setError(null);
    setIsConflict(false);

    if (!data.recordId || !data.version) {
      setError("정정 대상 식별자 또는 버전 정보가 없습니다. 새로고침 후 다시 시도해 주세요.");
      return;
    }

    const trimmedTitle = title.trim();
    const trimmedOrg = organization.trim();
    const trimmedContent = activityContent.trim();
    const trimmedComment = reviewComment.trim();

    if (!trimmedTitle) {
      setError("활동명을 입력해 주세요.");
      return;
    }
    if (!trimmedOrg) {
      setError("활동 기관을 입력해 주세요.");
      return;
    }

    const parsedHours = Number(approvedHours);
    if (
      !Number.isFinite(parsedHours) ||
      parsedHours <= 0 ||
      Math.round(parsedHours * 2) !== parsedHours * 2
    ) {
      setError("인정 시간은 0.5시간 단위의 양수로 입력해 주세요.");
      return;
    }

    const payload: {
      version: number;
      title?: string;
      organization?: string;
      approved_hours?: number;
      activity_content?: string;
      review_comment?: string | null;
    } = { version: data.version };

    if (trimmedTitle !== data.title.trim()) payload.title = trimmedTitle;
    if (trimmedOrg !== data.organization.trim()) payload.organization = trimmedOrg;
    if (parsedHours !== Number(data.approvedHours)) payload.approved_hours = parsedHours;
    if (trimmedContent !== data.activityContent.trim()) {
      if (!trimmedContent) {
        setError("활동 내용을 비울 수 없습니다.");
        return;
      }
      payload.activity_content = trimmedContent;
    }
    if (trimmedComment !== data.reviewComment.trim()) {
      payload.review_comment = trimmedComment || null;
    }

    if (Object.keys(payload).length <= 1) {
      setError("변경된 내용이 없습니다.");
      return;
    }

    setIsSubmitting(true);
    try {
      await volunteerApi.updateRecord(data.recordId, payload);
      data.onSaved?.();
      close();
    } catch (err) {
      if (isOptimisticLockConflict(err)) {
        setIsConflict(true);
        setError("다른 사용자가 먼저 수정했습니다. 최신 내역을 불러온 뒤 다시 시도해 주세요.");
      } else {
        setError(
          err instanceof ApiError
            ? err.message
            : "봉사 실적 정정 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="vol-edit-title"
      describedBy="vol-edit-desc"
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="vol-edit-title"
        title="승인 봉사 실적 정정"
        descriptionId="vol-edit-desc"
        description={`${data.student} · ${data.date} · 신청 ${data.appliedHours}h`}
      />
      <form
        aria-busy={isSubmitting}
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-gutter-md"
      >
        <div className="rounded-md bg-warning-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
          <Icon name="info" className="text-[18px] text-on-warning-container shrink-0 mt-0.5" />
          <p className="font-body text-body-sm text-on-warning-container text-pretty">
            관리자 권한으로 승인 완료 상태를 유지한 채 정정됩니다. 변경 전·후 내역은 감사 로그에 기록됩니다.
          </p>
        </div>
        {error ? (
          <div
            role="alert"
            className="flex flex-col gap-gutter-xs px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
          >
            <div className="flex items-start gap-gutter-sm">
              <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
              <span className="min-w-0 break-words">{error}</span>
            </div>
            {isConflict && data.onConflict ? (
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    data.onConflict?.();
                    close();
                  }}
                >
                  최신 내역 새로고침
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
        <fieldset disabled={isSubmitting} className="contents">
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="vol-edit-activity" className="font-label text-label-md text-on-surface">
                활동명
              </label>
              <input
                id="vol-edit-activity"
                type="text"
                required
                maxLength={150}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="vol-edit-org" className="font-label text-label-md text-on-surface">
                  활동 기관
                </label>
                <input
                  id="vol-edit-org"
                  type="text"
                  required
                  maxLength={150}
                  value={organization}
                  onChange={(event) => setOrganization(event.target.value)}
                  className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="vol-edit-hours" className="font-label text-label-md text-on-surface">
                  인정 시간 (0.5h 단위)
                </label>
                <input
                  id="vol-edit-hours"
                  type="number"
                  step="0.5"
                  min={0.5}
                  max={999.5}
                  required
                  value={approvedHours}
                  onChange={(event) => setApprovedHours(event.target.value)}
                  className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="vol-edit-content" className="font-label text-label-md text-on-surface">
                활동 내용 (선택)
              </label>
              <textarea
                id="vol-edit-content"
                rows={2}
                maxLength={1000}
                value={activityContent}
                onChange={(event) => setActivityContent(event.target.value)}
                placeholder="활동 내용 수정 시 입력"
                className="w-full px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="vol-edit-comment" className="font-label text-label-md text-on-surface">
                정정/심사 사유
              </label>
              <input
                id="vol-edit-comment"
                type="text"
                maxLength={500}
                value={reviewComment}
                onChange={(event) => setReviewComment(event.target.value)}
                placeholder="예: 시간 오기재 정정"
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
        </fieldset>
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog disabled={isSubmitting}>
            취소
          </Button>
          <Button
            variant="primary"
            size="md"
            pill
            type="submit"
            disabled={isSubmitting}
            className="gap-gutter-sm"
          >
            <Icon name="check_circle" className="text-[18px]" />
            {isSubmitting ? "저장 중..." : "정정 저장"}
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

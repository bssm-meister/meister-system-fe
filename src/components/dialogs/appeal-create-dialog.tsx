"use client";

import { useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { apiPost, isOptimisticLockConflict } from "@/lib/api";

export type AppealCreateData = {
  submissionId?: number;
  version?: number;
  title?: string;
  currentScore?: number | null;
  onSaved?: () => void | Promise<void>;
  onConflict?: () => void | Promise<void>;
};

export default function AppealCreateDialog() {
  const data = useDialogData<AppealCreateData>({});
  const { close } = useDialog();
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!data.submissionId || !data.version) {
      setError("이의신청 대상 제출 정보가 없습니다.");
      return;
    }
    const trimmed = reason.trim();
    if (!trimmed) {
      setError("이의 사유를 입력하세요.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      // BE SubmissionAppeal: { appeal_reason, version } (파일 첨부 미지원)
      await apiPost(`/submissions/${data.submissionId}/appeal`, {
        appeal_reason: trimmed,
        version: data.version,
      });
      await data.onSaved?.();
      close();
    } catch (err) {
      if (isOptimisticLockConflict(err)) {
        setError("제출 상태가 변경되었습니다. 목록을 새로고침한 뒤 다시 시도해 주세요.");
        await data.onConflict?.();
      } else {
        setError(err instanceof Error ? err.message : "이의신청 접수 중 오류가 발생했습니다.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="student-appeal-title"
      describedBy="student-appeal-desc"
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="student-appeal-title"
        title="학생 이의신청"
        descriptionId="student-appeal-desc"
        description={
          data.title
            ? `${data.title}${data.currentScore != null ? ` · 인정 ${data.currentScore}점` : ""}`
            : "인정 점수나 반려 사유에 대한 이의신청을 접수합니다"
        }
      />
      <form aria-busy={isSubmitting} onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
          >
            <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
            <span className="min-w-0 break-words">{error}</span>
          </div>
        ) : null}
        <fieldset disabled={isSubmitting} className="contents">
          {data.currentScore != null ? (
            <div className="rounded-md bg-surface-container-low p-gutter-md flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface-variant">
                현재 인정 점수
              </span>
              <span className="font-title text-title-lg text-on-surface tabular-nums">
                {data.currentScore}점
              </span>
            </div>
          ) : null}
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="appeal-reason" className="font-label text-label-md text-on-surface">
              이의 사유 (필수)
            </label>
            <textarea
              id="appeal-reason"
              name="appeal_reason"
              rows={4}
              required
              maxLength={5000}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="이의신청 사유와 근거를 구체적으로 작성해 주세요."
              className="w-full px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
            />
          </div>
          <div className="rounded-md bg-tertiary-container/60 text-on-tertiary-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
            <Icon name="info" className="text-[18px] shrink-0 mt-0.5" />
            <p className="font-body text-body-sm text-pretty">
              이의신청은 결과 통보 후 7일 안에 한 번만 할 수 있습니다. 추가 파일 첨부는 지원되지
              않으며, 필요한 경우 사유란에 구체적인 근거를 작성해 주세요.
            </p>
          </div>
          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
              <Icon name="gavel" className="text-[18px]" />
              {isSubmitting ? "접수 중..." : "이의신청"}
            </Button>
          </DialogFooter>
        </fieldset>
      </form>
    </DialogFrame>
  );
}

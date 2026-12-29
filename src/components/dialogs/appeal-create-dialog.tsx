"use client";

import { useState } from "react";
import {
  canAppealEvidence,
  evidenceTitle,
  grantedScoreLabel,
} from "@/app/student/evidence/evidences";
import { useSubmissionDetail } from "@/app/student/evidence/use-submissions";
import { submissionStatusText } from "@/lib/certification";
import { ErrorNotice } from "@/components/ui/error-notice";
import { SubmittedDialog } from "@/components/dialogs/submitted-dialog";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ApiError, isOptimisticLockConflict, submissionsApi } from "@/lib/api";
import { notifyDataChanged } from "@/lib/data-events";

export type AppealCreateData = { submissionId: number };

export default function AppealCreateDialog() {
  const data = useDialogData<AppealCreateData | null>(null);
  return data ? <AppealCreate submissionId={data.submissionId} /> : null;
}

function AppealCreate({ submissionId }: AppealCreateData) {
  const { data: detail, error: loadError, reload } = useSubmissionDetail(submissionId);
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canAppeal = detail !== null && canAppealEvidence(detail.status_code);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isSubmitting || !detail || !canAppeal) return;
    const trimmed = reason.trim();
    if (!trimmed) {
      setError("이의신청 사유를 입력해 주세요.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await submissionsApi.appeal(submissionId, {
        appeal_reason: trimmed,
        version: detail.version,
      });
      notifyDataChanged("submissions");
      setIsDone(true);
    } catch (err) {
      if (isOptimisticLockConflict(err)) {
        setError("그 사이 심사 결과가 바뀌었습니다. 최신 결과를 확인한 뒤 다시 신청해 주세요.");
        reload();
        notifyDataChanged("submissions");
      } else {
        setError(err instanceof ApiError ? err.message : "이의신청을 접수하지 못했습니다.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isDone) {
    return (
      <SubmittedDialog
        title="이의신청을 접수했습니다"
        description="검토 결과는 증빙 내역에서 확인할 수 있습니다."
      />
    );
  }

  return (
    <DialogFrame
      labelledBy="student-appeal-title"
      describedBy="student-appeal-desc"
      busy={isSubmitting}
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="student-appeal-title"
        title="이의신청"
        descriptionId="student-appeal-desc"
        description="인정 점수나 반려 결과를 다시 검토해 달라고 요청합니다"
      />
      <form
        aria-busy={isSubmitting}
        onSubmit={handleSubmit}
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
        {loadError ? <ErrorNotice onRetry={reload}>{loadError}</ErrorNotice> : null}
        {detail ? (
          <div className="rounded-md bg-surface-container-low p-gutter-md flex items-center justify-between gap-gutter-md">
            <span className="min-w-0 font-title text-title-md text-on-surface">
              {evidenceTitle(detail)}
            </span>
            <span className="font-label text-label-lg text-on-surface tabular-nums shrink-0">
              {submissionStatusText(detail.status_code, detail.status)}
              {detail.granted_score !== null
                ? ` · ${grantedScoreLabel(detail.granted_score, detail.status_code)}`
                : ""}
            </span>
          </div>
        ) : loadError ? null : (
          <p role="status" className="font-body text-body-md text-on-surface-variant">
            심사 결과를 불러오는 중입니다...
          </p>
        )}
        {detail && !canAppeal ? (
          <p className="font-body text-body-md text-on-surface">
            지금은 ‘{submissionStatusText(detail.status_code, detail.status)}’ 상태라 이의신청을 할 수 없습니다.
          </p>
        ) : null}
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="appeal-reason" className="font-label text-label-md text-on-surface">
            이의신청 사유 (필수)
          </label>
          <textarea
            id="appeal-reason"
            rows={4}
            required
            disabled={isSubmitting}
            maxLength={5000}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="어떤 점이 잘못되었다고 생각하는지 근거와 함께 적어 주세요"
            className="w-full px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
          />
        </div>
        <p className="font-body text-body-sm text-on-surface-variant text-pretty">
          이의신청은 결과가 나온 뒤 7일 안에 한 번만 할 수 있습니다. 파일은 붙일 수 없으니 근거는
          사유에 적어 주세요.
        </p>
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button
            size="md"
            pill
            type="submit"
            disabled={isSubmitting || !canAppeal}
            className="gap-gutter-sm"
          >
            <Icon name="gavel" className="text-[18px]" />
            {isSubmitting ? "접수 중..." : "이의신청"}
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

"use client";

import { useState } from "react";
import { canResubmitEvidence } from "@/app/student/evidence/evidences";
import { useSubmissionDetail } from "@/app/student/evidence/use-submissions";
import { submissionStatusText } from "@/lib/certification";
import { ErrorNotice } from "@/components/ui/error-notice";
import { SubmittedDialog } from "@/components/dialogs/submitted-dialog";
import { uploadHint, uploadSizeError } from "@/lib/upload-limit";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { FieldError, useFieldProblem } from "@/components/ui/field-error";
import { FilePicker } from "@/components/ui/file-picker";
import { Icon } from "@/components/ui/icon";
import { ApiError, isOptimisticLockConflict, submissionsApi } from "@/lib/api";
import type { SubmissionDetailView } from "@/lib/api/endpoints/submissions";
import { notifyDataChanged } from "@/lib/data-events";

export type EvidenceResubmitData = { submissionId: number };

const inputClass =
  "w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 aria-invalid:border-error";

export default function EvidenceResubmitDialog() {
  const data = useDialogData<EvidenceResubmitData | null>(null);
  return data ? <EvidenceResubmit submissionId={data.submissionId} /> : null;
}

/** 지금 저장된 제출 내용을 불러온 뒤에 폼을 연다. */
function EvidenceResubmit({ submissionId }: EvidenceResubmitData) {
  const { data: detail, error, reload } = useSubmissionDetail(submissionId);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);

  if (isDone) {
    return (
      <SubmittedDialog
        title="다시 제출했습니다"
        description="심사 결과는 증빙 내역에서 확인할 수 있습니다."
      />
    );
  }

  return (
    <DialogFrame
      labelledBy="sub-resubmit-title"
      describedBy="sub-resubmit-desc"
      busy={isSubmitting}
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="sub-resubmit-title"
        title="보완해서 다시 제출"
        descriptionId="sub-resubmit-desc"
        description="선생님 의견을 확인하고 고친 내용이나 새 자료를 올려 주세요"
      />
      {error ? <ErrorNotice onRetry={reload}>{error}</ErrorNotice> : null}
      {detail ? (
        <ResubmitForm
          detail={detail}
          isSubmitting={isSubmitting}
          onSubmittingChange={setIsSubmitting}
          onConflict={reload}
          onDone={() => setIsDone(true)}
        />
      ) : (
        <>
          {error ? null : (
            <p role="status" className="font-body text-body-md text-on-surface-variant">
              제출한 내용을 불러오는 중입니다...
            </p>
          )}
          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              닫기
            </Button>
          </DialogFooter>
        </>
      )}
    </DialogFrame>
  );
}

type ResubmitFormProps = {
  detail: SubmissionDetailView;
  isSubmitting: boolean;
  onSubmittingChange: (isSubmitting: boolean) => void;
  onConflict: () => void;
  onDone: () => void;
};

function ResubmitForm({
  detail,
  isSubmitting,
  onSubmittingChange,
  onConflict,
  onDone,
}: ResubmitFormProps) {
  const [title, setTitle] = useState(detail.detail ?? "");
  const [activityDate, setActivityDate] = useState(detail.activity_date?.slice(0, 10) ?? "");
  const [description, setDescription] = useState(detail.description ?? "");
  const [linkUrl, setLinkUrl] = useState(detail.link_url ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const field = useFieldProblem();
  const canResubmit = canResubmitEvidence(detail.status_code);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isSubmitting || !canResubmit) return;
    if (!title.trim()) {
      field.report({ id: "resubmit-detail", message: "활동명을 입력해 주세요." });
      return;
    }
    const sizeError = uploadSizeError(file);
    if (sizeError) {
      field.report({ id: "resubmit-file", message: sizeError });
      return;
    }

    const form = new FormData();
    form.append("version", String(detail.version));
    form.append("detail", title.trim());
    if (activityDate) form.append("activity_date", activityDate);
    if (description.trim()) form.append("description", description.trim());
    if (linkUrl.trim()) form.append("link_url", linkUrl.trim());
    if (file) form.append("file", file);

    onSubmittingChange(true);
    setError(null);
    try {
      await submissionsApi.resubmit(detail.submission_id, form);
      notifyDataChanged("submissions");
      onDone();
    } catch (err) {
      if (isOptimisticLockConflict(err)) {
        setError(
          "그 사이 이 제출의 심사 상태가 바뀌었습니다. 최신 의견을 확인한 뒤 다시 제출해 주세요.",
        );
        onConflict();
        notifyDataChanged("submissions");
      } else {
        setError(err instanceof ApiError ? err.message : "다시 제출하지 못했습니다.");
      }
    } finally {
      onSubmittingChange(false);
    }
  }

  return (
    <form
      aria-busy={isSubmitting}
      onSubmit={handleSubmit}
      onChange={field.clear}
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
      <fieldset disabled={isSubmitting} className="contents">
        {detail.teacher_comment ? (
          <div className="rounded-md bg-warning-container/60 text-on-warning-container p-gutter-md flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg">선생님 의견</span>
            <p className="font-body text-body-md text-pretty whitespace-pre-wrap">
              {detail.teacher_comment}
            </p>
          </div>
        ) : null}
        {!canResubmit ? (
          <p className="font-body text-body-md text-on-surface">
            지금은 ‘{submissionStatusText(detail.status_code, detail.status)}’ 상태라 다시 제출할 수 없습니다.
          </p>
        ) : null}
        <div className="grid md:grid-cols-3 gap-gutter-md">
          <div className="md:col-span-2 flex flex-col gap-gutter-xs">
            <label htmlFor="resubmit-detail" className="font-label text-label-md text-on-surface">
              활동명 (필수)
            </label>
            <input
              id="resubmit-detail"
              type="text"
              required
              maxLength={200}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className={inputClass}
              {...field.invalidProps("resubmit-detail")}
            />
            <FieldError problem={field.problem} id="resubmit-detail" />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="resubmit-date" className="font-label text-label-md text-on-surface">
              활동일
            </label>
            <input
              id="resubmit-date"
              type="date"
              value={activityDate}
              onChange={(event) => setActivityDate(event.target.value)}
              className={`${inputClass} tabular-nums`}
            />
          </div>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="resubmit-desc" className="font-label text-label-md text-on-surface">
            활동 설명
          </label>
          <textarea
            id="resubmit-desc"
            rows={3}
            maxLength={10000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="활동 내용과 이번에 보완한 점을 적어 주세요"
            className={`${inputClass} resize-none`}
          />
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="resubmit-file" className="font-label text-label-md text-on-surface">
            새 파일
          </label>
          <FilePicker
            id="resubmit-file"
            surface="lowest"
            accept=".pdf,.jpg,.jpeg,.png,.webp"
            file={file}
            onChange={setFile}
            placeholder={detail.original_filename ?? "파일을 선택하세요"}
            hint={detail.file_path ? "선택하지 않으면 지금 파일을 그대로 씁니다" : uploadHint}
            errorId={field.errorIdOf("resubmit-file")}
          />
          <FieldError problem={field.problem} id="resubmit-file" />
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="resubmit-link" className="font-label text-label-md text-on-surface">
            증빙 링크
          </label>
          <input
            id="resubmit-link"
            type="url"
            maxLength={500}
            value={linkUrl}
            onChange={(event) => setLinkUrl(event.target.value)}
            placeholder="https://..."
            className={inputClass}
          />
        </div>
      </fieldset>
      <DialogFooter>
        <Button variant="text" size="compact" pill closesDialog>
          취소
        </Button>
        <Button
          size="md"
          pill
          type="submit"
          disabled={isSubmitting || !canResubmit}
          className="gap-gutter-sm"
        >
          <Icon name="send" className="text-[18px]" />
          {isSubmitting ? "제출 중..." : "다시 제출"}
        </Button>
      </DialogFooter>
    </form>
  );
}

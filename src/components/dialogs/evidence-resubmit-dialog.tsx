"use client";

import { useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { isOptimisticLockConflict, normalizeDate, submissionsApi } from "@/lib/api";

export type EvidenceResubmitData = {
  submissionId?: number;
  version?: number;
  title?: string;
  area?: string;
  teacherComment?: string | null;
  activityDate?: string | null;
  onSaved?: () => void | Promise<void>;
  onConflict?: () => void | Promise<void>;
};

export default function EvidenceResubmitDialog() {
  const data = useDialogData<EvidenceResubmitData>({});
  const { close } = useDialog();

  const [detail, setDetail] = useState(data.title ?? "");
  const [activityDate, setActivityDate] = useState(data.activityDate ?? "");
  const [description, setDescription] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!data.submissionId || !data.version) {
      setError("재제출 대상 제출 정보가 없습니다.");
      return;
    }

    const form = new FormData();
    form.append("version", String(data.version));
    if (detail.trim()) form.append("detail", detail.trim());
    if (activityDate.trim()) {
      const normalized = normalizeDate(activityDate);
      if (!normalized) {
        setError("활동일 형식(YYYY-MM-DD)이 올바르지 않습니다.");
        return;
      }
      form.append("activity_date", normalized);
    }
    if (description.trim()) form.append("description", description.trim());
    if (linkUrl.trim()) form.append("link_url", linkUrl.trim());
    if (file) form.append("file", file);

    setIsSubmitting(true);
    setError(null);
    try {
      await submissionsApi.resubmit(data.submissionId, form);
      await data.onSaved?.();
      close();
    } catch (err) {
      if (isOptimisticLockConflict(err)) {
        setError("제출 상태가 이미 변경되었습니다. 새로고침 후 다시 확인해 주세요.");
        await data.onConflict?.();
      } else {
        setError(err instanceof Error ? err.message : "보완 재제출 중 오류가 발생했습니다.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="sub-resubmit-title"
      describedBy="sub-resubmit-desc"
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="sub-resubmit-title"
        title="보완 재제출"
        descriptionId="sub-resubmit-desc"
        description="보완 요청 사유를 확인하고 수정된 증빙 자료를 다시 올립니다"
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
          {data.teacherComment ? (
            <div className="rounded-md bg-error-container text-on-error-container p-gutter-md flex items-start gap-gutter-sm">
              <p className="font-body text-body-md text-pretty">{data.teacherComment}</p>
            </div>
          ) : null}
          <div className="pb-gutter-md border-b border-outline-variant/40 flex items-center justify-between gap-gutter-md">
            <div className="flex flex-col min-w-0">
              {data.area ? (
                <span className="font-label text-label-md text-on-surface-variant">{data.area}</span>
              ) : null}
              <span className="font-title text-title-md text-on-surface">
                {data.title ?? "증빙 보완"}
              </span>
            </div>
            <Badge tone="warning" className="shrink-0">
              보완 필요
            </Badge>
          </div>
          <div className="grid grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="resubmit-detail" className="font-label text-label-md text-on-surface">
                활동명 (수정 시)
              </label>
              <input
                id="resubmit-detail"
                type="text"
                maxLength={200}
                value={detail}
                onChange={(event) => setDetail(event.target.value)}
                className="w-full min-h-10 px-gutter-md py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="resubmit-date" className="font-label text-label-md text-on-surface">
                활동일 (수정 시)
              </label>
              <input
                id="resubmit-date"
                type="date"
                value={activityDate}
                onChange={(event) => setActivityDate(event.target.value)}
                className="w-full min-h-10 px-gutter-md py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface tabular-nums"
              />
            </div>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">새 증빙 파일 (선택)</span>
            <label className="rounded-md bg-surface-container-lowest border border-outline-variant/60 px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md cursor-pointer">
              <div className="flex items-center gap-gutter-sm min-w-0">
                <div className="w-9 h-9 rounded-sm bg-success-container text-on-success-container flex items-center justify-center shrink-0">
                  <Icon name="description" className="text-[20px]" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-label text-label-lg text-on-surface truncate">
                    {file ? file.name : "파일 변경이 필요하면 선택하세요"}
                  </span>
                  {file ? (
                    <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                      {(file.size / 1024 / 1024).toFixed(2)}MB · 업로드 준비 완료
                    </span>
                  ) : null}
                </div>
              </div>
              <span className="font-label text-label-md text-primary shrink-0">파일 선택</span>
              <input
                type="file"
                className="sr-only"
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              />
            </label>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="resubmit-link" className="font-label text-label-md text-on-surface">
              증빙 링크 URL (선택)
            </label>
            <input
              id="resubmit-link"
              type="url"
              maxLength={500}
              value={linkUrl}
              onChange={(event) => setLinkUrl(event.target.value)}
              placeholder="https://..."
              className="w-full min-h-10 px-gutter-md py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface"
            />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="resubmit-memo" className="font-label text-label-md text-on-surface">
              보완 메모
            </label>
            <textarea
              id="resubmit-memo"
              rows={2}
              maxLength={10000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="보완한 내용을 간단히 적어 주세요."
              className="w-full px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
            />
          </div>
          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
              <Icon name="send" className="text-[18px]" />
              {isSubmitting ? "제출 중..." : "다시 제출"}
            </Button>
          </DialogFooter>
        </fieldset>
      </form>
    </DialogFrame>
  );
}

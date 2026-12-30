"use client";

import { useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { SubmittedDialog } from "@/components/dialogs/submitted-dialog";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ApiError, useAuth } from "@/lib/api";
import { apiPost } from "@/lib/api/client";
import { screensOf } from "@/lib/roles";

export type BugReportDialogData = {
  onSubmitted?: () => void;
};

export default function BugReportDialog() {
  const data = useDialogData<BugReportDialogData>({});
  const { user } = useAuth();
  const [pagePath, setPagePath] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isSubmitting) return;
    const t = title.trim();
    const d = description.trim();
    if (t.length < 2) {
      setError("제목을 2자 이상 입력해 주세요.");
      return;
    }
    if (d.length < 5) {
      setError("내용을 5자 이상 입력해 주세요.");
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      await apiPost("/bug-reports", {
        title: t,
        description: d,
        page_path: pagePath || null,
      });
      data.onSubmitted?.();
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "버그 신고 접수에 실패했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (done) {
    return (
      <SubmittedDialog
        title="버그 신고를 접수했습니다"
        description="제보해 주셔서 감사합니다. 담당자가 확인 후 조치하겠습니다."
      />
    );
  }

  return (
    <DialogFrame
      labelledBy="bug-report-title"
      describedBy="bug-report-desc"
      busy={isSubmitting}
      className="max-w-[520px]"
    >
      <DialogHeader
        titleId="bug-report-title"
        title="버그 · 불편사항 신고"
        descriptionId="bug-report-desc"
        description="이용 중 발견한 오류나 개선이 필요한 부분을 알려 주세요."
      />
      <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-gutter-md">
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
          >
            <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        ) : null}
        {user ? (
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="bug-page" className="font-label text-label-md text-on-surface">
              문제가 생긴 화면 (선택)
            </label>
            <select
              id="bug-page"
              value={pagePath}
              onChange={(e) => setPagePath(e.target.value)}
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            >
              <option value="">잘 모르겠음</option>
              {screensOf(user.role).map(({ href, label }) => (
                <option key={href} value={href}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="bug-title" className="font-label text-label-md text-on-surface">
            제목
          </label>
          <input
            id="bug-title"
            type="text"
            required
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="예: 봉사시간 화면에서 버튼이 눌리지 않습니다"
            className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="bug-desc" className="font-label text-label-md text-on-surface">
            상세 내용
          </label>
          <textarea
            id="bug-desc"
            required
            rows={4}
            maxLength={2000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="어떤 화면에서 어떤 동작을 했을 때 문제가 발생했는지 적어 주세요."
            className="w-full px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 resize-y"
          />
        </div>
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" disabled={isSubmitting}>
            <Icon name="bug_report" className="text-[18px]" />
            {isSubmitting ? "접수 중..." : "신고 접수"}
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

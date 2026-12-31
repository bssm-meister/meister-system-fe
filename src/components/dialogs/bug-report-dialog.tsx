"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { SubmittedDialog } from "@/components/dialogs/submitted-dialog";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ApiError, useAuth } from "@/lib/api";
import { apiPost } from "@/lib/api/client";
import { inquiryScreen, screensOf } from "@/lib/roles";

export type BugReportDialogData = {
  onSubmitted?: () => void;
};

/** 어느 화면에서나 여는 문의 창. 지금 보고 있던 화면을 미리 골라 둔다. */
export default function BugReportDialog() {
  const data = useDialogData<BugReportDialogData>({});
  const { user } = useAuth();
  const pathname = usePathname();
  const [pagePath, setPagePath] = useState(() => (user ? inquiryScreen(user.role, pathname) : ""));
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
      setError(err instanceof ApiError ? err.message : "문의를 보내지 못했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (done) {
    return (
      <SubmittedDialog
        title="문의를 보냈습니다"
        description={
          user?.role === "student"
            ? "관리자가 확인합니다. 급한 일은 담임 선생님께 직접 말씀드리세요."
            : "관리자가 확인합니다."
        }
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
        title="문의하기"
        descriptionId="bug-report-desc"
        description="오류나 불편한 점, 바라는 점을 적어 주세요. 관리자에게 전달됩니다."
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
              어느 화면인가요? (선택)
            </label>
            <select
              id="bug-page"
              value={pagePath}
              onChange={(e) => setPagePath(e.target.value)}
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            >
              <option value="">정하지 않음</option>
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
            내용
          </label>
          <textarea
            id="bug-desc"
            required
            rows={4}
            maxLength={2000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="오류라면 무엇을 눌렀을 때 어떻게 되었는지 적어 주세요."
            className="w-full px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 resize-y"
          />
        </div>
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" disabled={isSubmitting}>
            {isSubmitting ? "보내는 중..." : "보내기"}
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

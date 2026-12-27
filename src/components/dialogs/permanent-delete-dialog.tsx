"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";
import { adminApi, ApiError } from "@/lib/api";

type SystemPurgeResult = {
  dry_run?: boolean;
  expired_students?: number;
  deleted_submissions?: number;
  deleted_volunteer_plans?: number;
  deleted_volunteer_records?: number;
  deleted_merits?: number;
  deleted_files?: number;
};

export type PermanentDeleteDialogData = {
  mode?: "soft-delete" | "system-purge";
  account?: {
    uuid: string;
    id: string;
    name: string;
  };
  onSaved?: () => void;
};

const CONFIRM_PHRASE = "영구 삭제";

export default function PermanentDeleteDialog() {
  const data = useDialogData<PermanentDeleteDialogData>({ mode: "system-purge" });
  const { close } = useDialog();
  const isSoftDelete = data.mode === "soft-delete" && Boolean(data.account?.uuid);

  // Soft-delete state
  const [reason, setReason] = useState("");

  // System purge state
  const [target, setTarget] = useState<"all" | "soft_deleted" | "expired_students">("soft_deleted");
  const [retentionDays, setRetentionDays] = useState<number>(730);
  const [confirmText, setConfirmText] = useState("");
  const [preview, setPreview] = useState<SystemPurgeResult | null>(null);
  const [purgeResult, setPurgeResult] = useState<SystemPurgeResult | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(!isSoftDelete);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPurgePreview = useCallback(
    async (t: "all" | "soft_deleted" | "expired_students", days: number) => {
      setIsLoadingPreview(true);
      setError(null);
      try {
        const res = (await adminApi.systemPurge({
          target: t,
          retention_days: days,
          dry_run: true,
        })) as SystemPurgeResult;
        setPreview(res);
      } catch (err) {
        setError(
          err instanceof ApiError ? err.message : "영구 정리 대상 조회 중 오류가 발생했습니다.",
        );
      } finally {
        setIsLoadingPreview(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (isSoftDelete) return;
    const timer = window.setTimeout(() => {
      void loadPurgePreview("soft_deleted", 730);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [isSoftDelete, loadPurgePreview]);

  async function handleSoftDelete(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data.account?.uuid || isSubmitting) return;
    const trimmed = reason.trim();
    if (!trimmed) {
      setError("비활성화 사유를 입력해 주세요.");
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      await adminApi.softDeleteUser(data.account.uuid, trimmed);
      data.onSaved?.();
      close();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "계정 비활성화 처리 중 오류가 발생했습니다.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handlePurge(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting || confirmText.trim() !== CONFIRM_PHRASE) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const res = (await adminApi.systemPurge({
        target,
        retention_days: retentionDays,
        dry_run: false,
      })) as SystemPurgeResult;
      setPurgeResult(res);
      data.onSaved?.();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "영구 정리 실행 중 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isSoftDelete && data.account) {
    return (
      <DialogFrame
        labelledBy="perm-del-title"
        describedBy="perm-del-desc"
        role="alertdialog"
        className="max-w-[480px]"
      >
        <DialogHeader
          titleId="perm-del-title"
          title="계정 비활성화 (Soft Delete)"
          icon="warning"
          tone="warning"
        />
        <form
          aria-busy={isSubmitting}
          onSubmit={(e) => void handleSoftDelete(e)}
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
          <p id="perm-del-desc" className="font-body text-body-md text-on-surface-variant text-pretty">
            <strong className="text-on-surface">
              {data.account.name} ({data.account.id})
            </strong>{" "}
            계정을 비활성화하고 모든 활성 세션을 즉시 만료시킵니다. 이후 언제든 복구할 수 있습니다.
          </p>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="soft-del-reason" className="font-label text-label-md text-on-surface">
              비활성화 사유 (필수, 최대 255자)
            </label>
            <input
              id="soft-del-reason"
              type="text"
              maxLength={255}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="예: 전출/퇴직으로 인한 계정 비활성화"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button
              variant="destructive"
              size="md"
              pill
              type="submit"
              disabled={isSubmitting || !reason.trim()}
              className="gap-gutter-sm"
            >
              <Icon name="person_off" className="text-[18px]" />
              {isSubmitting ? "처리 중..." : "비활성화"}
            </Button>
          </DialogFooter>
        </form>
      </DialogFrame>
    );
  }

  const totalPreviewCount =
    (preview?.expired_students ?? 0) +
    (preview?.deleted_submissions ?? 0) +
    (preview?.deleted_volunteer_plans ?? 0) +
    (preview?.deleted_volunteer_records ?? 0) +
    (preview?.deleted_merits ?? 0);

  return (
    <DialogFrame
      labelledBy="perm-del-title"
      describedBy="perm-del-desc"
      role="alertdialog"
      className="max-w-[520px]"
    >
      <DialogHeader
        titleId="perm-del-title"
        title={purgeResult ? "영구 정리 완료" : "보관 만료 데이터 영구 삭제"}
        icon={purgeResult ? "check_circle" : "warning"}
        tone={purgeResult ? "success" : "error"}
      />
      {error ? (
        <div
          role="alert"
          className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
        >
          <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
          <span className="min-w-0 break-words">{error}</span>
        </div>
      ) : null}
      {purgeResult ? (
        <div className="flex flex-col gap-gutter-md">
          <div className="rounded-md bg-surface-container-lowest border border-outline-variant/40 p-gutter-md grid grid-cols-2 gap-gutter-sm font-body text-body-sm tabular-nums">
            <div>만료 학생 파기: {purgeResult.expired_students ?? 0}명</div>
            <div>삭제 증빙: {purgeResult.deleted_submissions ?? 0}건</div>
            <div>삭제 봉사 계획: {purgeResult.deleted_volunteer_plans ?? 0}건</div>
            <div>삭제 봉사 기록: {purgeResult.deleted_volunteer_records ?? 0}건</div>
            <div>삭제 상벌점: {purgeResult.deleted_merits ?? 0}건</div>
            <div>삭제 첨부파일: {purgeResult.deleted_files ?? 0}개</div>
          </div>
          <DialogFooter>
            <Button variant="primary" size="md" pill closesDialog>
              확인
            </Button>
          </DialogFooter>
        </div>
      ) : (
        <form
          aria-busy={isLoadingPreview || isSubmitting}
          onSubmit={(e) => void handlePurge(e)}
          className="flex flex-col gap-gutter-md"
        >
          <p id="perm-del-desc" className="font-body text-body-md text-on-surface-variant text-pretty">
            보관 기간이 지난 소프트 삭제 레코드 또는 만료 학생 데이터를 즉시 영구 삭제하며 복구할 수
            없습니다.
          </p>
          <div className="grid grid-cols-2 gap-gutter-sm items-end">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="purge-target" className="font-label text-label-md text-on-surface">
                정리 대상
              </label>
              <select
                id="purge-target"
                value={target}
                onChange={(e) =>
                  setTarget(e.target.value as "all" | "soft_deleted" | "expired_students")
                }
                className="min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md"
              >
                <option value="soft_deleted">소프트 삭제 레코드</option>
                <option value="expired_students">만료 학생 PII</option>
                <option value="all">전체</option>
              </select>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="purge-days" className="font-label text-label-md text-on-surface">
                보관 일수 기준
              </label>
              <input
                id="purge-days"
                type="number"
                min={1}
                max={3650}
                value={retentionDays}
                onChange={(e) => setRetentionDays(Math.max(1, Number(e.target.value) || 1))}
                className="min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md tabular-nums"
              />
            </div>
          </div>
          <Button
            variant="secondary"
            size="compact"
            disabled={isLoadingPreview || isSubmitting}
            onClick={() => void loadPurgePreview(target, retentionDays)}
          >
            시뮬레이션 새로고침
          </Button>
          {preview ? (
            <div className="rounded-md bg-surface-container-lowest border border-outline-variant/40 p-gutter-md grid grid-cols-2 gap-gutter-xs font-body text-body-sm tabular-nums text-on-surface-variant">
              <div>만료 학생: {preview.expired_students ?? 0}명</div>
              <div>증빙: {preview.deleted_submissions ?? 0}건</div>
              <div>봉사 계획: {preview.deleted_volunteer_plans ?? 0}건</div>
              <div>봉사 기록: {preview.deleted_volunteer_records ?? 0}건</div>
              <div>상벌점: {preview.deleted_merits ?? 0}건</div>
            </div>
          ) : null}
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="perm-del-input" className="font-label text-label-md text-on-surface">
              확인 문구 입력
            </label>
            <input
              id="perm-del-input"
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder={CONFIRM_PHRASE}
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-error/70 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-error focus:ring-2 focus:ring-error/20"
            />
            <p className="font-label text-label-md text-on-surface-variant">
              확인하려면 <strong>{CONFIRM_PHRASE}</strong> 를 입력하세요
            </p>
          </div>
          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button
              variant="destructive"
              size="md"
              pill
              type="submit"
              disabled={
                isSubmitting ||
                isLoadingPreview ||
                confirmText.trim() !== CONFIRM_PHRASE ||
                totalPreviewCount === 0
              }
              className="gap-gutter-sm"
            >
              <Icon name="delete_forever" className="text-[18px]" />
              {isSubmitting ? "삭제 중..." : "영구 삭제"}
            </Button>
          </DialogFooter>
        </form>
      )}
    </DialogFrame>
  );
}

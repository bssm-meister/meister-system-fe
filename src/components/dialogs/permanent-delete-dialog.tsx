"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";
import { adminApi, ApiError } from "@/lib/api";
import type { SystemPurgeInput } from "@/lib/api/endpoints/admin";
import { useLatestRequest } from "@/lib/hooks/use-latest-request";

type PurgeTarget = NonNullable<SystemPurgeInput["target"]>;

type SystemPurgeResult = {
  expired_students?: number;
  deleted_submissions?: number;
  deleted_volunteer_plans?: number;
  deleted_volunteer_records?: number;
  deleted_merits?: number;
  deleted_files?: number;
};

/** 어떤 조건으로 확인한 결과인지 함께 둔다. 삭제는 이 조건으로만 한다. */
type PurgePreview = { target: PurgeTarget; days: number; result: SystemPurgeResult };

type Account = { uuid: string; id: string; name: string };

export type PermanentDeleteDialogData = {
  mode?: "soft-delete" | "system-purge";
  account?: Account;
  onSaved?: () => void;
};

const CONFIRM_PHRASE = "영구 삭제";
const DEFAULT_RETENTION_DAYS = 730;

const targetLabels: Record<PurgeTarget, string> = {
  soft_deleted: "삭제한 기록",
  expired_students: "보관 기한이 지난 학생 정보",
  all: "삭제한 기록과 보관 기한이 지난 학생 정보",
};

const resultFields: Array<{ key: keyof SystemPurgeResult; label: string; unit: string }> = [
  { key: "expired_students", label: "학생", unit: "명" },
  { key: "deleted_submissions", label: "증빙", unit: "건" },
  { key: "deleted_volunteer_plans", label: "봉사 계획", unit: "건" },
  { key: "deleted_volunteer_records", label: "봉사 기록", unit: "건" },
  { key: "deleted_merits", label: "상벌점", unit: "건" },
  { key: "deleted_files", label: "첨부파일", unit: "개" },
];

/** 응답에 들어 있는 항목만 적는다 */
function describeResult(result: SystemPurgeResult): string {
  return resultFields
    .filter(({ key }) => typeof result[key] === "number")
    .map(({ key, label, unit }) => `${label} ${result[key]}${unit}`)
    .join(" · ");
}

function countTargets(result: SystemPurgeResult): number {
  return resultFields.reduce((sum, { key }) => sum + (result[key] ?? 0), 0);
}

function ErrorBanner({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
    >
      <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
      <span className="min-w-0 break-words">{children}</span>
    </div>
  );
}

export default function PermanentDeleteDialog() {
  const { mode, account, onSaved } = useDialogData<PermanentDeleteDialogData>({});
  if (mode === "soft-delete" && account) {
    return <DeactivateAccount account={account} onSaved={onSaved} />;
  }
  return <SystemPurge onSaved={onSaved} />;
}

function DeactivateAccount({ account, onSaved }: { account: Account; onSaved?: () => void }) {
  const { close } = useDialog();
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = reason.trim();
    if (!trimmed || isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await adminApi.softDeleteUser(account.uuid, trimmed);
      onSaved?.();
      close();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "계정을 비활성화하지 못했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="perm-del-title"
      describedBy="perm-del-desc"
      role="alertdialog"
      busy={isSubmitting}
      className="max-w-[480px]"
    >
      <DialogHeader
        titleId="perm-del-title"
        title="계정을 비활성화할까요?"
        icon="warning"
        tone="warning"
      />
      <form
        aria-busy={isSubmitting}
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-gutter-md"
      >
        {error ? <ErrorBanner>{error}</ErrorBanner> : null}
        <p id="perm-del-desc" className="font-body text-body-md text-on-surface-variant text-pretty">
          <strong className="text-on-surface">
            {account.name} ({account.id})
          </strong>{" "}
          계정으로 로그인할 수 없게 하고, 로그인된 기기에서도 모두 로그아웃합니다. 나중에 다시 사용하게
          할 수 있습니다.
        </p>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="soft-del-reason" className="font-label text-label-md text-on-surface">
            비활성화 사유 (필수, 255자까지)
          </label>
          <input
            id="soft-del-reason"
            type="text"
            required
            maxLength={255}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="예: 전출, 퇴직"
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

function SystemPurge({ onSaved }: { onSaved?: () => void }) {
  const begin = useLatestRequest();
  const [target, setTarget] = useState<PurgeTarget>("soft_deleted");
  const [days, setDays] = useState(String(DEFAULT_RETENTION_DAYS));
  const [preview, setPreview] = useState<PurgePreview | null>(null);
  const [confirmText, setConfirmText] = useState("");
  const [purged, setPurged] = useState<SystemPurgeResult | null>(null);
  const [isChecking, setIsChecking] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsedDays = Number(days);
  const isDaysValid =
    days.trim() !== "" && Number.isInteger(parsedDays) && parsedDays >= 1 && parsedDays <= 3650;

  const check = useCallback(
    async (nextTarget: PurgeTarget, nextDays: number) => {
      const isCurrent = begin();
      setIsChecking(true);
      setError(null);
      try {
        const result = (await adminApi.systemPurge({
          target: nextTarget,
          retention_days: nextDays,
          dry_run: true,
        })) as SystemPurgeResult;
        if (isCurrent()) setPreview({ target: nextTarget, days: nextDays, result });
      } catch (err) {
        if (!isCurrent()) return;
        setError(err instanceof ApiError ? err.message : "삭제 대상을 확인하지 못했습니다.");
      } finally {
        if (isCurrent()) setIsChecking(false);
      }
    },
    [begin],
  );

  useEffect(() => {
    void Promise.resolve().then(() => check("soft_deleted", DEFAULT_RETENTION_DAYS));
  }, [check]);

  /** 조건이 바뀌면 확인한 결과와 진행 중인 확인을 모두 버린다. 보지 않은 대상을 지우면 안 된다. */
  function discardPreview() {
    begin();
    setIsChecking(false);
    setPreview(null);
    setConfirmText("");
    setError(null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting || !preview || confirmText.trim() !== CONFIRM_PHRASE) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const result = (await adminApi.systemPurge({
        target: preview.target,
        retention_days: preview.days,
        dry_run: false,
      })) as SystemPurgeResult;
      setPurged(result);
      onSaved?.();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "영구 삭제 중 오류가 발생했습니다. 대상을 다시 확인해 주세요.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const targetCount = preview ? countTargets(preview.result) : 0;

  return (
    <DialogFrame
      labelledBy="perm-del-title"
      describedBy="perm-del-desc"
      role="alertdialog"
      busy={isSubmitting}
      className="max-w-[520px]"
    >
      <DialogHeader
        titleId="perm-del-title"
        title={purged ? "영구 삭제했습니다" : "보관 만료 데이터 영구 삭제"}
        icon={purged ? "check_circle" : "warning"}
        tone={purged ? "success" : "error"}
      />
      {error ? <ErrorBanner>{error}</ErrorBanner> : null}
      {purged ? (
        <>
          <p
            id="perm-del-desc"
            role="status"
            className="font-body text-body-md text-on-surface tabular-nums text-pretty"
          >
            {describeResult(purged) || "삭제한 개수는 감사 로그에서 확인하세요."}
          </p>
          <DialogFooter>
            <Button variant="primary" size="md" pill closesDialog>
              확인
            </Button>
          </DialogFooter>
        </>
      ) : (
        <form
          aria-busy={isChecking || isSubmitting}
          onSubmit={(e) => void handleSubmit(e)}
          className="flex flex-col gap-gutter-md"
        >
          <p id="perm-del-desc" className="font-body text-body-md text-on-surface-variant text-pretty">
            지운 데이터는 되살릴 수 없습니다. 대상을 먼저 확인한 뒤 삭제하세요.
          </p>
          <fieldset disabled={isSubmitting} className="contents">
            <div className="grid sm:grid-cols-2 gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="purge-target" className="font-label text-label-md text-on-surface">
                  지울 대상
                </label>
                <select
                  id="purge-target"
                  value={target}
                  onChange={(e) => {
                    setTarget(e.target.value as PurgeTarget);
                    discardPreview();
                  }}
                  className="min-h-11 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface"
                >
                  <option value="soft_deleted">{targetLabels.soft_deleted}</option>
                  <option value="expired_students">{targetLabels.expired_students}</option>
                  <option value="all">둘 다</option>
                </select>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="purge-days" className="font-label text-label-md text-on-surface">
                  보관 기간 (일)
                </label>
                <input
                  id="purge-days"
                  type="number"
                  min={1}
                  max={3650}
                  required
                  value={days}
                  onChange={(e) => {
                    setDays(e.target.value);
                    discardPreview();
                  }}
                  aria-describedby="purge-days-hint"
                  className="min-h-11 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface tabular-nums"
                />
                <span
                  id="purge-days-hint"
                  className="font-body text-body-sm text-on-surface-variant tabular-nums"
                >
                  1~3650일
                </span>
              </div>
            </div>

            {isChecking ? (
              <p
                role="status"
                className="rounded-md bg-surface-container-low p-gutter-md font-body text-body-sm text-on-surface-variant"
              >
                삭제 대상을 확인하는 중...
              </p>
            ) : !preview ? (
              <Button
                variant="secondary"
                size="compact"
                disabled={!isDaysValid}
                onClick={() => void check(target, parsedDays)}
              >
                삭제 대상 확인
              </Button>
            ) : (
              <div className="rounded-md bg-surface-container-lowest border border-outline-variant/40 p-gutter-md flex flex-col gap-gutter-xs font-body text-body-md text-on-surface tabular-nums">
                <span>
                  {preview.days}일이 지난 {targetLabels[preview.target]}
                </span>
                <strong>
                  {targetCount > 0 ? describeResult(preview.result) : "지울 데이터가 없습니다."}
                </strong>
              </div>
            )}

            {preview && targetCount > 0 ? (
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="perm-del-input"
                  className="font-label text-label-md text-on-surface text-pretty"
                >
                  위 데이터를 모두 지우려면 &lsquo;{CONFIRM_PHRASE}&rsquo;라고 입력하세요
                </label>
                <input
                  id="perm-del-input"
                  type="text"
                  autoComplete="off"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-error/70 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-error focus:ring-2 focus:ring-error/20"
                />
              </div>
            ) : null}
          </fieldset>
          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button
              variant="destructive"
              size="md"
              pill
              type="submit"
              disabled={isSubmitting || targetCount === 0 || confirmText.trim() !== CONFIRM_PHRASE}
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

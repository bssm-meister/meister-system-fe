"use client";

import { useCallback, useEffect, useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { ErrorNotice } from "@/components/ui/error-notice";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { adminApi, ApiError } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useLatestRequest } from "@/lib/hooks/use-latest-request";

type StorageGcResult = {
  scanned?: number;
  orphans_found?: number;
  orphans_cleaned?: number;
  bytes_freed?: number;
  expired_exports_found?: number;
  expired_exports_cleaned?: number;
};

export type OrphanCleanupDialogData = {
  onSaved?: () => void;
};

const MAX_HOURS = 8760;

function formatBytes(bytes: number | undefined): string {
  if (bytes === undefined) return "알 수 없음";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function formatCount(count: number | undefined): string {
  return count === undefined ? "알 수 없음" : `${count}개`;
}

export default function OrphanCleanupDialog() {
  const data = useDialogData<OrphanCleanupDialogData>({});
  const begin = useLatestRequest();

  const [hoursInput, setHoursInput] = useState("1");
  /** 확인한 결과와 그때의 조건. 지울 때는 화면에 보인 이 조건만 쓴다. */
  const [preview, setPreview] = useState<{ hours: number; stats: StorageGcResult } | null>(null);
  const [result, setResult] = useState<StorageGcResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hours = Number(hoursInput);
  const isHoursValid = Number.isInteger(hours) && hours >= 1 && hours <= MAX_HOURS;

  const loadPreview = useCallback(
    async (targetHours: number) => {
      const isCurrent = begin();
      setIsLoading(true);
      setPreview(null);
      setError(null);
      try {
        const stats = (await adminApi.storageGc({
          grace_period_hours: targetHours,
          dry_run: true,
        })) as StorageGcResult;
        if (isCurrent()) setPreview({ hours: targetHours, stats });
      } catch (err) {
        if (!isCurrent()) return;
        setError(err instanceof ApiError ? err.message : "지울 파일을 확인하지 못했습니다.");
      } finally {
        if (isCurrent()) setIsLoading(false);
      }
    },
    [begin],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => void loadPreview(1), 0);
    return () => window.clearTimeout(timer);
  }, [loadPreview]);

  async function handleCleanup() {
    if (!preview || isRunning) return;
    setIsRunning(true);
    setError(null);
    try {
      const res = (await adminApi.storageGc({
        grace_period_hours: preview.hours,
        dry_run: false,
      })) as StorageGcResult;
      setResult(res);
      data.onSaved?.();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "첨부파일을 정리하지 못했습니다.");
    } finally {
      setIsRunning(false);
    }
  }

  const isCountUnknown =
    preview?.stats.orphans_found === undefined &&
    preview?.stats.expired_exports_found === undefined;
  const removable =
    (preview?.stats.orphans_found ?? 0) + (preview?.stats.expired_exports_found ?? 0);
  const shown = result ?? preview?.stats;
  const stats = result
    ? [
        { label: "지운 첨부파일", value: formatCount(result.orphans_cleaned) },
        { label: "지운 내보내기 파일", value: formatCount(result.expired_exports_cleaned) },
        { label: "확보한 용량", value: formatBytes(result.bytes_freed) },
      ]
    : [
        { label: "연결이 끊긴 첨부파일", value: formatCount(shown?.orphans_found) },
        { label: "기간이 지난 내보내기 파일", value: formatCount(shown?.expired_exports_found) },
        { label: "확보할 용량", value: formatBytes(shown?.bytes_freed) },
      ];

  return (
    // 결과 화면은 틀을 새로 만든다. 앞에서 바꾼 시간 때문에 닫을 때 "저장하지 않고"를 묻지 않게 한다.
    <DialogFrame
      confirmDiscard={false}
      key={result ? "result" : "form"}
      labelledBy="orphan-title"
      describedBy="orphan-desc"
      busy={isRunning}
      className="max-w-[500px]"
    >
      <DialogHeader
        titleId="orphan-title"
        title={result ? "첨부파일을 정리했습니다" : "연결이 끊긴 첨부파일 정리"}
        descriptionId="orphan-desc"
        description={
          result
            ? "아래 파일을 저장 공간에서 지웠습니다."
            : "어디에도 쓰이지 않는 첨부파일과 기간이 지난 내보내기 파일을 지웁니다."
        }
        icon={result ? "check_circle" : "cleaning_services"}
        tone={result ? "success" : "warning"}
      />
      {error ? (
        <ErrorNotice
          onRetry={!preview && isHoursValid ? () => void loadPreview(hours) : undefined}
        >
          {error}
        </ErrorNotice>
      ) : null}
      {!result ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (isHoursValid) void loadPreview(hours);
          }}
          className="flex flex-col gap-gutter-xs"
        >
          <label htmlFor="gc-hours" className="font-label text-label-md text-on-surface">
            올린 지 몇 시간이 지난 파일을 지울까요?
          </label>
          <div className="flex items-center gap-gutter-sm">
            <input
              id="gc-hours"
              type="number"
              min={1}
              max={MAX_HOURS}
              step={1}
              required
              disabled={isRunning}
              value={hoursInput}
              onChange={(event) => setHoursInput(event.target.value)}
              className="flex-1 min-w-0 min-h-10 px-gutter-md rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md tabular-nums"
            />
            <Button variant="secondary" size="compact" type="submit" disabled={isLoading || isRunning}>
              다시 확인
            </Button>
          </div>
          <span className="font-body text-body-sm text-on-surface-variant">
            지금 올리는 중인 파일을 지우지 않도록 1시간 이상으로 정하세요.
          </span>
        </form>
      ) : null}
      {isLoading ? (
        <p role="status" className="font-body text-body-md text-on-surface-variant">
          지울 파일을 확인하는 중입니다...
        </p>
      ) : shown ? (
        <dl className="grid grid-cols-3 gap-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant/40 p-gutter-md"
        >
          {stats.map((item, index) => (
            <div
              key={item.label}
              className={cn(
                "flex flex-col justify-between gap-gutter-xs min-w-0",
                index > 0 && "pl-gutter-sm border-l border-outline-variant/40",
              )}
            >
              <dt className="font-label text-label-md text-on-surface-variant">{item.label}</dt>
              <dd className="font-title text-title-md text-on-surface tabular-nums">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      {!result && preview ? (
        <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
          {preview.hours !== hours
            ? "시간을 바꿨습니다. ‘다시 확인’을 눌러 지울 파일을 확인해 주세요."
            : isCountUnknown
              ? "지울 파일이 몇 개인지 알 수 없습니다. ‘다시 확인’을 눌러 주세요."
              : removable > 0
                ? `모두 ${removable}개를 지웁니다. 지운 파일은 되돌릴 수 없습니다.`
                : "지울 파일이 없습니다."}
        </p>
      ) : null}
      <DialogFooter>
        {result ? (
          <Button variant="primary" size="md" pill closesDialog>
            확인
          </Button>
        ) : (
          <>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button
              variant="destructive"
              size="md"
              pill
              disabled={isLoading || isRunning || removable === 0 || preview?.hours !== hours}
              onClick={() => void handleCleanup()}
              className="gap-gutter-sm"
            >
              <Icon name="delete" className="text-[18px]" />
              {isRunning ? "지우는 중..." : removable > 0 ? `${removable}개 지우기` : "지우기"}
            </Button>
          </>
        )}
      </DialogFooter>
    </DialogFrame>
  );
}

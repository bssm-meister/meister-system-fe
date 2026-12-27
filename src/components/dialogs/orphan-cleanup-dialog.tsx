"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";
import { adminApi, ApiError } from "@/lib/api";
import { cn } from "@/lib/cn";

type StorageGcResult = {
  scanned?: number;
  orphans_found?: number;
  orphans_cleaned?: number;
  bytes_freed?: number;
  expired_exports_found?: number;
  expired_exports_cleaned?: number;
  cleaned_files?: string[];
};

export type OrphanCleanupDialogData = {
  onSaved?: () => void;
};

function formatBytes(bytes: number | undefined): string {
  const value = Number(bytes ?? 0);
  if (value <= 0) return "0 B";
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  if (value < 1024 * 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(1)} MB`;
  return `${(value / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export default function OrphanCleanupDialog() {
  const data = useDialogData<OrphanCleanupDialogData>({});

  const [graceHours, setGraceHours] = useState<number>(1);
  const [preview, setPreview] = useState<StorageGcResult | null>(null);
  const [result, setResult] = useState<StorageGcResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runDryRun = useCallback(async (hours: number) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = (await adminApi.storageGc({
        grace_period_hours: hours,
        dry_run: true,
      })) as StorageGcResult;
      setPreview(res);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "스토리지 고아 파일 시뮬레이션을 실행하지 못했습니다.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void runDryRun(1);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [runDryRun]);

  async function handleCleanup() {
    if (isRunning) return;
    setIsRunning(true);
    setError(null);
    try {
      const res = (await adminApi.storageGc({
        grace_period_hours: graceHours,
        dry_run: false,
      })) as StorageGcResult;
      setResult(res);
      data.onSaved?.();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "고아 파일 정리에 실패했습니다.");
    } finally {
      setIsRunning(false);
    }
  }

  const shown = result ?? preview;
  const stats = [
    {
      caption: "검사한 파일",
      title: isLoading ? "—" : String(shown?.scanned ?? 0),
      className: "text-on-surface",
    },
    {
      caption: result ? "정리된 파일" : "고아 파일",
      title: isLoading ? "—" : String(result ? (shown?.orphans_cleaned ?? 0) : (shown?.orphans_found ?? 0)),
      className: "text-on-surface",
      divider: true,
    },
    {
      caption: result ? "확보한 용량" : "회수 가능",
      title: isLoading ? "—" : formatBytes(shown?.bytes_freed),
      className: result ? "text-success" : "text-primary",
      divider: true,
    },
  ];

  return (
    <DialogFrame
      labelledBy="orphan-result-title"
      describedBy="orphan-result-desc"
      className="max-w-[500px]"
    >
      <DialogHeader
        titleId="orphan-result-title"
        title={result ? "정리 완료" : "스토리지 고아 파일 정리"}
        descriptionId="orphan-result-desc"
        description={
          result
            ? "DB 미참조 고아 파일 및 만료 내보내기 파일을 정리했습니다"
            : "유예 시간이 지난 DB 미참조 파일과 만료 내보내기 파일을 점검·정리합니다"
        }
        icon={result ? "check_circle" : "cleaning_services"}
        tone={result ? "success" : "warning"}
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
      {!result ? (
        <div className="flex items-end gap-gutter-sm">
          <div className="flex-1 flex flex-col gap-gutter-xs">
            <label htmlFor="gc-hours" className="font-label text-label-md text-on-surface">
              유예 시간 (시간)
            </label>
            <input
              id="gc-hours"
              type="number"
              min={1}
              max={8760}
              value={graceHours}
              onChange={(e) => setGraceHours(Math.max(1, Number(e.target.value) || 1))}
              className="w-full min-h-10 px-gutter-md rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md tabular-nums"
            />
          </div>
          <Button
            variant="secondary"
            size="compact"
            disabled={isLoading || isRunning}
            onClick={() => void runDryRun(graceHours)}
          >
            시뮬레이션
          </Button>
        </div>
      ) : null}
      <div className="grid grid-cols-3 gap-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant/40 p-gutter-md">
        {stats.map((item) => (
          <div
            key={item.caption}
            className={cn(
              "flex flex-col gap-gutter-xs",
              item.divider && "pl-gutter-sm border-l border-outline-variant/40",
            )}
          >
            <span className="font-label text-label-md text-on-surface-variant">{item.caption}</span>
            <span className={cn("font-title text-title-lg tabular-nums", item.className)}>
              {item.title}
            </span>
          </div>
        ))}
      </div>
      <DialogFooter>
        {result ? (
          <Button variant="primary" size="md" pill closesDialog className="gap-gutter-sm">
            <Icon name="check" className="text-[18px]" />
            확인
          </Button>
        ) : (
          <>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button
              variant="primary"
              size="md"
              pill
              disabled={isLoading || isRunning || (preview?.orphans_found ?? 0) === 0}
              onClick={() => void handleCleanup()}
              className="gap-gutter-sm"
            >
              <Icon name="cleaning_services" className="text-[18px]" />
              {isRunning ? "정리 중..." : "정리 실행"}
            </Button>
          </>
        )}
      </DialogFooter>
    </DialogFrame>
  );
}

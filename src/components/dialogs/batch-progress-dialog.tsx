"use client";

import { useEffect, useRef, useState } from "react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { ProgressBar } from "@/components/ui/progress-bar";
import { ApiError, tasksApi, type BatchTaskStatus, type TaskInfo } from "@/lib/api";
import { cn } from "@/lib/cn";

export type BatchProgressDialogData = {
  taskId: string;
  title: string;
  unit: string;
  onComplete?: (info: TaskInfo) => void;
};

const statusMeta: Record<BatchTaskStatus, { label: string; tone: BadgeTone }> = {
  QUEUED: { label: "대기중", tone: "pending" },
  PROCESSING: { label: "진행중", tone: "info" },
  COMPLETED: { label: "완료", tone: "success" },
  FAILED: { label: "실패", tone: "error" },
};

function nowStamp() {
  return new Date().toLocaleTimeString("ko-KR", { hour12: false });
}

export default function BatchProgressDialog() {
  const data = useDialogData<BatchProgressDialogData>({ taskId: "", title: "", unit: "건" });
  const { taskId, title, unit } = data;
  const onCompleteRef = useRef(data.onComplete);
  useEffect(() => {
    onCompleteRef.current = data.onComplete;
  }, [data.onComplete]);

  const [info, setInfo] = useState<TaskInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>([]);

  const completedCalledRef = useRef(false);
  const lastStatusRef = useRef<string | null>(null);
  const lastProcessedRef = useRef<number>(-1);

  useEffect(() => {
    if (!taskId) return;
    let active = true;
    let pollTimer: number | null = null;
    let sseCleanup: (() => void) | null = null;

    const appendLog = (line: string) => {
      if (!active) return;
      setLogs((prev) => [...prev.slice(-19), `${nowStamp()}  ${line}`]);
    };

    const stopTimers = () => {
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
        pollTimer = null;
      }
      if (sseCleanup) {
        sseCleanup();
        sseCleanup = null;
      }
    };

    const applyInfo = (next: TaskInfo) => {
      if (!active) return;
      setInfo(next);
      setError(null);

      if (
        lastStatusRef.current !== next.status ||
        lastProcessedRef.current !== next.processed_items
      ) {
        lastStatusRef.current = next.status;
        lastProcessedRef.current = next.processed_items;
        const label = statusMeta[next.status].label;
        appendLog(
          `${label} · ${next.processed_items} / ${next.total_items}${unit}${next.error_count > 0 ? ` · 오류 ${next.error_count}` : ""}`,
        );
      }

      if (next.status === "COMPLETED" || next.status === "FAILED") {
        stopTimers();
        if (!completedCalledRef.current) {
          completedCalledRef.current = true;
          onCompleteRef.current?.(next);
        }
      }
    };

    const fetchStatus = async () => {
      try {
        const next = await tasksApi.status(taskId);
        applyInfo(next);
      } catch (err) {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : "작업 상태를 불러오지 못했습니다.");
      }
    };

    const handleSsePayload = (event: MessageEvent<string>) => {
      try {
        const parsed = JSON.parse(event.data) as Partial<TaskInfo>;
        if (parsed.status && parsed.status in statusMeta) {
          applyInfo({
            task_id: parsed.task_id ?? taskId,
            task_type: parsed.task_type ?? "",
            status: parsed.status,
            progress_pct: Number(parsed.progress_pct ?? 0),
            total_items: Number(parsed.total_items ?? 0),
            processed_items: Number(parsed.processed_items ?? 0),
            error_count: Number(parsed.error_count ?? 0),
            started_at: parsed.started_at ?? null,
          });
        }
      } catch {
        // 비-JSON 하트비트/메시지 무시
      }
    };

    void fetchStatus();
    pollTimer = window.setInterval(() => {
      void fetchStatus();
    }, 1500);

    sseCleanup = tasksApi.subscribeProgress(taskId, {
      onMessage: handleSsePayload,
      events: {
        progress: handleSsePayload,
        completed: handleSsePayload,
        failed: handleSsePayload,
      },
      onError: () => {
        // SSE 실패 시 폴링으로 계속 상태를 추적한다.
      },
    });

    return () => {
      active = false;
      stopTimers();
    };
  }, [taskId, unit]);

  const percent = Math.max(0, Math.min(100, Math.round(info?.progress_pct ?? 0)));
  const currentStatus = info?.status ?? null;
  const meta = currentStatus ? statusMeta[currentStatus] : null;
  const isFinished = currentStatus === "COMPLETED" || currentStatus === "FAILED";

  return (
    <DialogFrame
      labelledBy="batch-prog-title"
      describedBy="batch-prog-desc"
      className="max-w-[520px]"
    >
      <DialogHeader
        titleId="batch-prog-title"
        title={
          <span className="inline-flex items-center gap-gutter-sm flex-wrap">
            <span>{title}</span>
            {meta ? <Badge tone={meta.tone}>{meta.label}</Badge> : null}
          </span>
        }
        descriptionId="batch-prog-desc"
        description={
          isFinished
            ? "작업이 끝났습니다."
            : "창을 닫아도 작업은 계속 진행됩니다."
        }
        closable={false}
      />
      {error ? (
        <div
          role="alert"
          className="rounded-md bg-error-container px-gutter-md py-gutter-sm font-body text-body-sm text-error"
        >
          {error}
        </div>
      ) : null}
      <div className="flex flex-col gap-gutter-xs">
        <div className="flex items-center justify-between gap-gutter-sm">
          <span
            className={cn(
              "font-title text-title-md tabular-nums",
              currentStatus === "FAILED" ? "text-error" : "text-primary",
            )}
          >
            {percent}%
          </span>
          <span className="font-label text-label-lg text-on-surface tabular-nums">
            {info ? `${info.processed_items} / ${info.total_items}${unit}` : "확인하는 중..."}
            {info && info.error_count > 0 ? (
              <span className="ml-gutter-xs text-error">· 오류 {info.error_count}건</span>
            ) : null}
          </span>
        </div>
        <ProgressBar
          label={`${title} 진행률`}
          value={percent}
          size="lg"
          barClassName={currentStatus === "FAILED" ? "bg-error" : undefined}
        />
      </div>
      <div className="rounded-md bg-surface-container-lowest border border-outline-variant/40 p-gutter-md flex flex-col gap-gutter-xs max-h-48 overflow-y-auto">
        {logs.length > 0 ? (
          logs.map((log, index) => (
            <div
              key={`${index}-${log}`}
              className={cn(
                "font-body text-body-sm tabular-nums",
                index === logs.length - 1 ? "text-primary" : "text-on-surface-variant",
              )}
            >
              {log}
            </div>
          ))
        ) : (
          <div className="font-body text-body-sm text-on-surface-variant">
            진행 상황을 기다리는 중...
          </div>
        )}
      </div>
      <DialogFooter>
        <Button variant="primary" size="md" pill closesDialog>
          {isFinished ? "닫기" : "창 닫기"}
        </Button>
      </DialogFooter>
    </DialogFrame>
  );
}

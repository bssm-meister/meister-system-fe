"use client";

import { Button } from "@/components/ui/button";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { ProgressBar } from "@/components/ui/progress-bar";
import { cn } from "@/lib/cn";

const example = {
  title: "봉사시간 반영 중",
  done: 248,
  total: 398,
  unit: "건",
  logs: [
    "[22:08:11] 1365_봉사실적_2026-11.xlsx 검증 완료 (398건)",
    "[22:08:14] 2학년 1반 · 김민준(2107) +4h 반영",
    "[22:08:15] 2학년 1반 · 박서윤(2109) +4h 반영",
    "[22:08:16] 2학년 1반 · 한소희(2112) +4h 반영 중...",
  ],
};

export default function BatchProgressDialog() {
  const { title, done, total, unit, logs } = useDialogData(example);
  const percent = Math.floor((done / total) * 100);

  return (
    <DialogFrame
      labelledBy="batch-prog-title"
      describedBy="batch-prog-desc"
      className="max-w-[520px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex flex-col gap-gutter-xs">
        <h1
          id="batch-prog-title"
          className="font-headline text-headline-md text-on-surface text-balance"
        >
          {title}
        </h1>
        <p
          id="batch-prog-desc"
          className="font-body text-body-md text-on-surface-variant text-pretty"
        >
          창을 닫아도 작업은 계속됩니다
        </p>
      </header>
      <div className="flex flex-col gap-gutter-xs">
        <div className="flex items-center justify-between gap-gutter-sm">
          <span className="font-title text-title-md text-primary tabular-nums">{percent}%</span>
          <span className="font-label text-label-lg text-on-surface tabular-nums">
            {done} / {total}
            {unit}
          </span>
        </div>
        <ProgressBar value={percent} size="lg" />
      </div>
      <div className="rounded-md bg-surface-container-lowest border border-outline-variant/40 p-gutter-md flex flex-col gap-gutter-xs">
        {logs.map((log, index) => (
          <div
            key={log}
            className={cn(
              "font-mono text-mono-sm tabular-nums",
              index === logs.length - 1 ? "text-primary" : "text-on-surface-variant",
            )}
          >
            {log}
          </div>
        ))}
      </div>
      <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
        <Button variant="text" size="compact" pill closesDialog>
          백그라운드로
        </Button>
        <Button
          variant="neutral"
          size="md"
          pill
          closesDialog
          className="focus-visible:ring-secondary"
        >
          중단
        </Button>
      </footer>
    </DialogFrame>
  );
}

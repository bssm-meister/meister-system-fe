"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "./icon";

type ToggleChipProps = { label: string; defaultPressed?: boolean };

export function ToggleChip({ label, defaultPressed = false }: ToggleChipProps) {
  const [pressed, setPressed] = useState(defaultPressed);

  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={() => setPressed((value) => !value)}
      className={cn(
        "inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full border font-label text-label-md tabular-nums whitespace-nowrap transition-colors duration-state-change",
        "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary",
        pressed
          ? "bg-primary-soft text-primary border-primary/40"
          : "bg-surface-container-lowest text-on-surface-variant border-outline-variant/60 hover:bg-surface-container",
      )}
    >
      <Icon name={pressed ? "check" : "add"} className="text-[16px]" />
      {label}
    </button>
  );
}

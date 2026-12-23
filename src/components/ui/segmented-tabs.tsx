"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "./icon";

export type TabItem = { label: string; count?: string; icon?: string };

type SegmentedTabsProps = {
  /** 스크린 리더가 읽는 탭 묶음 이름 */
  label: string;
  items: TabItem[];
  defaultIndex?: number;
  size?: "md" | "lg";
  shape?: "segment" | "pill";
  fullWidth?: boolean;
  scrollable?: boolean;
  className?: string;
  onChange?: (index: number) => void;
};

export function SegmentedTabs({
  label,
  items,
  defaultIndex = 0,
  size = "md",
  shape = "segment",
  fullWidth = false,
  scrollable = false,
  className,
  onChange,
}: SegmentedTabsProps) {
  const [selected, setSelected] = useState(defaultIndex);
  const listRef = useRef<HTMLDivElement>(null);

  function select(index: number) {
    setSelected(index);
    onChange?.(index);
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (selected + step + items.length) % items.length;
    select(next);
    listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  }

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={label}
      onKeyDown={handleKeyDown}
      className={cn(
        "items-center gap-gutter-xs",
        fullWidth ? "flex w-full" : "inline-flex",
        scrollable ? "overflow-x-auto" : "flex-wrap",
        shape === "segment" && "p-gutter-xs rounded-md bg-surface-container-highest/60",
        className,
      )}
    >
      {items.map((item, index) => {
        const active = index === selected;
        return (
          <button
            key={item.label}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => select(index)}
            className={cn(
              "inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs font-label whitespace-nowrap tabular-nums transition-colors duration-state-change",
              "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary",
              size === "lg" ? "text-label-lg" : "text-label-md",
              fullWidth && "flex-1",
              shape === "pill" ? "min-h-9 rounded-full shrink-0" : "rounded-sm",
              shape === "pill"
                ? active
                  ? "bg-serenity/30 text-on-serenity dark:text-serenity"
                  : "bg-surface-container-lowest text-on-surface-variant hover:text-on-surface"
                : active
                  ? "bg-surface-container-lowest text-on-surface"
                  : "text-on-surface-variant hover:text-on-surface",
            )}
          >
            {item.icon ? <Icon name={item.icon} className="text-[16px]" /> : null}
            {item.label}
            {item.count ? (
              <span className="inline-flex items-center justify-center min-w-5 px-gutter-xs rounded-full bg-warning-container text-on-warning-container text-label-sm">
                {item.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

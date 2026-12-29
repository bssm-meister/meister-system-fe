"use client";

import { useRef, useState } from "react";
import { useDialog } from "@/components/dialogs/dialog-provider";
import type { DialogId } from "@/components/dialogs/registry";
import { cn } from "@/lib/cn";
import { Icon } from "./icon";

export type TabItem = {
  label: string;
  count?: string;
  icon?: string;
  /** 내용을 바꾸는 대신 다이얼로그를 여는 탭 */
  dialog?: DialogId;
};

type SegmentedTabsProps = {
  /** 스크린 리더가 읽는 탭 묶음 이름 */
  label: string;
  items: TabItem[];
  defaultIndex?: number;
  /** sm은 탭이 많은 관리자 화면용으로 좌우 여백이 좁다 */
  size?: "sm" | "md" | "lg";
  shape?: "segment" | "pill";
  fullWidth?: boolean;
  scrollable?: boolean;
  /**
   * 모바일에서의 모양. scroll은 옆으로 밀고, fill은 폭을 똑같이 나눈다(두세 개일 때).
   * chips는 관리자 화면의 알약 모양이고, 화면에 주요 버튼이 없으면 chips-primary로 강조한다.
   */
  mobile?: "scroll" | "fill" | "chips" | "chips-primary";
  className?: string;
  onChange?: (index: number) => void;
};

const mobileLists = {
  scroll: "max-lg:bg-surface-container-high",
  fill: "max-lg:bg-surface-container-high",
  chips: "max-lg:p-0 max-lg:pb-1 max-lg:rounded-none max-lg:bg-transparent",
  "chips-primary": "max-lg:p-0 max-lg:pb-1 max-lg:rounded-none max-lg:bg-transparent",
};

const mobileTabs = {
  scroll: "max-lg:min-h-9 max-lg:px-gutter-sm max-lg:shrink-0",
  fill: "max-lg:min-h-10 max-lg:px-gutter-sm max-lg:flex-1",
  chips:
    "max-lg:min-h-9 max-lg:px-gutter-sm max-lg:shrink-0 max-lg:rounded-full max-lg:bg-surface-container max-lg:aria-selected:bg-secondary-container max-lg:aria-selected:text-on-secondary-container",
  "chips-primary":
    "max-lg:min-h-9 max-lg:px-gutter-sm max-lg:shrink-0 max-lg:rounded-full max-lg:bg-surface-container max-lg:aria-selected:bg-primary max-lg:aria-selected:text-on-primary",
};

export function SegmentedTabs({
  label,
  items,
  defaultIndex = 0,
  size = "md",
  shape = "segment",
  fullWidth = false,
  scrollable = false,
  mobile = "scroll",
  className,
  onChange,
}: SegmentedTabsProps) {
  const [selected, setSelected] = useState(defaultIndex);
  const { open } = useDialog();
  const listRef = useRef<HTMLDivElement>(null);

  function select(index: number) {
    const { dialog } = items[index];
    if (dialog) return open(dialog);
    setSelected(index);
    onChange?.(index);
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    const activeIndex = buttons
      ? Array.from(buttons).indexOf(document.activeElement as HTMLButtonElement)
      : -1;
    const current = activeIndex >= 0 ? activeIndex : selected;
    const next = (current + step + items.length) % items.length;
    if (!items[next].dialog) {
      select(next);
    }
    buttons?.[next]?.focus();
  }

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={label}
      onKeyDown={handleKeyDown}
      className={cn(
        "items-center",
        fullWidth ? "flex w-full" : "inline-flex",
        scrollable ? "overflow-x-auto" : "flex-wrap",
        shape === "segment" && "p-gutter-xs rounded-md",
        // 모바일에서는 줄을 바꾸지 않고 옆으로 민다
        shape === "segment" &&
          !fullWidth &&
          cn(
            "max-lg:flex max-lg:w-full max-lg:flex-nowrap max-lg:overflow-x-auto max-lg:gap-gutter-xs",
            mobileLists[mobile],
          ),
        shape === "segment" && size !== "md" ? "bg-surface-container" : "gap-gutter-xs",
        shape === "segment" && size === "md" && "bg-surface-container-highest/60",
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
              "inline-flex items-center justify-center gap-gutter-xs py-gutter-xs font-label whitespace-nowrap tabular-nums cursor-pointer transition-colors duration-state-change",
              "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary",
              size === "lg" ? "text-label-md lg:text-label-lg" : "text-label-md",
              shape === "pill" ? "min-h-9 px-gutter-md rounded-full shrink-0" : "min-h-10 px-gutter-md rounded",
              fullWidth && "flex-1",
              shape === "segment" && mobileTabs[mobile],
              shape === "pill"
                ? active
                  ? "bg-serenity-soft text-on-serenity-soft"
                  : "bg-surface-container-lowest text-on-surface-variant hover:text-on-surface"
                : active
                  ? "bg-surface-container-lowest text-on-surface"
                  : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-lowest/60",
            )}
          >
            {active && mobile === "fill" ? (
              <Icon name="check" className="text-[16px] text-primary lg:hidden" />
            ) : null}
            {item.icon ? <Icon name={item.icon} className="text-[16px]" /> : null}
            {item.label}
            {item.count ? (
              <span className="inline-flex items-center justify-center min-w-5 px-gutter-xs rounded-full bg-warning-container text-on-warning-container text-label-md">
                {item.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

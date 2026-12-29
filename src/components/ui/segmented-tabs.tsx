"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "./icon";

export type TabItem = {
  label: string;
  count?: string;
  icon?: string;
};

type SegmentedTabsProps = {
  /** 스크린 리더가 읽는 탭 묶음 이름 */
  label: string;
  items: TabItem[];
  defaultIndex?: number;
  /** 고른 탭을 바깥에서 정할 때 넘긴다. 넘기지 않으면 스스로 기억한다. */
  selectedIndex?: number;
  /** sm은 탭이 많은 관리자 화면용으로 좌우 여백이 좁다 */
  size?: "sm" | "md" | "lg";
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
  scroll: "max-lg:min-h-11 max-lg:px-gutter-sm max-lg:shrink-0",
  fill: "max-lg:min-h-11 max-lg:px-gutter-sm max-lg:flex-1",
  chips:
    "max-lg:min-h-11 max-lg:px-gutter-sm max-lg:shrink-0 max-lg:rounded-full max-lg:bg-surface-container max-lg:aria-selected:bg-secondary-container max-lg:aria-selected:text-on-secondary-container",
  "chips-primary":
    "max-lg:min-h-11 max-lg:px-gutter-sm max-lg:shrink-0 max-lg:rounded-full max-lg:bg-surface-container max-lg:aria-selected:bg-primary max-lg:aria-selected:text-on-primary",
};

export function SegmentedTabs({
  label,
  items,
  defaultIndex = 0,
  selectedIndex,
  size = "md",
  mobile = "scroll",
  className,
  onChange,
}: SegmentedTabsProps) {
  const [ownIndex, setOwnIndex] = useState(defaultIndex);
  const selected = selectedIndex ?? ownIndex;
  const listRef = useRef<HTMLDivElement>(null);

  function select(index: number) {
    setOwnIndex(index);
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
        "inline-flex flex-wrap items-center p-gutter-xs rounded-md",
        // 모바일에서는 줄을 바꾸지 않고 옆으로 민다
        "max-lg:flex max-lg:w-full max-lg:flex-nowrap max-lg:overflow-x-auto max-lg:gap-gutter-xs",
        size === "md" ? "gap-gutter-xs bg-surface-container-highest/60" : "bg-surface-container",
        mobileLists[mobile],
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
              "min-h-10 px-gutter-md rounded",
              mobileTabs[mobile],
              active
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

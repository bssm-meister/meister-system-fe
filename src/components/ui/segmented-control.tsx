import { useId } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "./icon";

export type Segment = {
  label: string;
  /** 벌점처럼 고르면 붉게 보여야 하는 선택지 */
  tone?: "error";
};

type SegmentedControlProps = {
  label: string;
  items: Segment[];
  defaultIndex?: number;
  size?: "md" | "lg";
  onChange?: (index: number) => void;
};

/** 둘 중 하나를 고르는 입력. 선택 상태는 라디오가 갖고 있어 폼 값으로도 쓸 수 있다. */
export function SegmentedControl({
  label,
  items,
  defaultIndex = 0,
  size = "md",
  onChange,
}: SegmentedControlProps) {
  const name = useId();

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid grid-flow-col auto-cols-fr p-gutter-xs rounded-md bg-surface-container-highest/80 gap-gutter-xs"
    >
      {items.map((item, index) => (
        <label
          key={item.label}
          className={cn(
            "relative inline-flex items-center justify-center gap-gutter-xs px-gutter-sm min-h-10 rounded font-label whitespace-nowrap tabular-nums cursor-pointer transition-colors duration-state-change",
            "text-on-surface-variant hover:text-on-surface has-checked:bg-surface-container-lowest has-focus-visible:ring-2 has-focus-visible:ring-primary",
            size === "lg" ? "text-label-lg" : "text-label-md",
            item.tone === "error" ? "has-checked:text-error" : "has-checked:text-on-surface",
          )}
        >
          <input
            type="radio"
            name={name}
            value={item.label}
            defaultChecked={index === defaultIndex}
            onChange={onChange ? () => onChange(index) : undefined}
            className="peer sr-only"
          />
          <Icon
            name="check"
            className={cn(
              "opacity-0 peer-checked:opacity-100 transition-opacity text-[16px] shrink-0",
              item.tone === "error" ? "text-error" : "text-primary",
            )}
          />
          {item.label}
        </label>
      ))}
    </div>
  );
}

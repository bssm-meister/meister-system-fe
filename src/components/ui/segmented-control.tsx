import { useId } from "react";
import { DialogButton } from "@/components/dialogs/dialog-button";
import type { DialogId } from "@/components/dialogs/registry";
import { cn } from "@/lib/cn";
import { Icon } from "./icon";

export type Segment = {
  label: string;
  /** 같은 자리에서 다른 다이얼로그로 넘어가는 선택지 */
  dialog?: DialogId;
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
  const segment = cn(
    "inline-flex items-center justify-center gap-gutter-xs px-gutter-sm min-h-10 rounded-sm font-label whitespace-nowrap tabular-nums cursor-pointer transition-colors duration-state-change",
    "text-on-surface-variant hover:text-on-surface",
    size === "lg" ? "text-label-lg" : "text-label-md",
  );

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid grid-flow-col auto-cols-fr p-gutter-xs rounded-md bg-surface-container-highest/80 gap-gutter-xs"
    >
      {items.map((item, index) =>
        item.dialog ? (
          <DialogButton
            key={item.label}
            dialog={item.dialog}
            className={cn(
              segment,
              "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary",
            )}
          >
            {item.label}
          </DialogButton>
        ) : (
          <label
            key={item.label}
            className={cn(
              segment,
              "relative has-checked:bg-surface-container-lowest has-focus-visible:ring-2 has-focus-visible:ring-primary",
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
                "hidden peer-checked:block text-[16px]",
                item.tone === "error" ? "text-error" : "text-primary",
              )}
            />
            {item.label}
          </label>
        ),
      )}
    </div>
  );
}

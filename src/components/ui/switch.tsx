"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

type SwitchProps = Omit<React.ComponentProps<"button">, "role" | "onChange" | "type"> & {
  /** 바깥에서 상태를 가질 때 */
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
};

export function Switch({
  checked: controlled,
  defaultChecked = false,
  onCheckedChange,
  className,
  ...props
}: SwitchProps) {
  const [uncontrolled, setChecked] = useState(defaultChecked);
  const checked = controlled ?? uncontrolled;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => {
        setChecked(!checked);
        onCheckedChange?.(!checked);
      }}
      className={cn(
        "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-state-change",
        "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
        checked ? "bg-primary" : "bg-surface-container-highest",
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          "inline-block h-3.5 w-3.5 rounded-full bg-surface-container-lowest transition-transform duration-state-change",
          checked ? "translate-x-[18px]" : "translate-x-[3px]",
        )}
      />
    </button>
  );
}

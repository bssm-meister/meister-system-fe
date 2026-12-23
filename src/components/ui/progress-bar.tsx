import { cn } from "@/lib/cn";

type ProgressBarProps = {
  value: number;
  max?: number;
  /** 넘기면 스크린 리더가 진행률로 읽는다. 옆에 같은 값이 글자로 있으면 비워 둔다. */
  label?: string;
  size?: "sm" | "md" | "lg";
  /** 채운 부분의 색 */
  barClassName?: string;
};

const heights = { sm: "h-1.5", md: "h-2", lg: "h-2.5" };

export function ProgressBar({
  value,
  max = 100,
  label,
  size = "sm",
  barClassName = "bg-primary",
}: ProgressBarProps) {
  return (
    <div
      {...(label
        ? {
            role: "progressbar",
            "aria-label": label,
            "aria-valuenow": value,
            "aria-valuemin": 0,
            "aria-valuemax": max,
          }
        : { "aria-hidden": true })}
      className={cn("w-full rounded-full bg-surface-container overflow-hidden", heights[size])}
    >
      <div
        className={cn("h-full rounded-full", barClassName)}
        style={{ width: `${(value / max) * 100}%` }}
      />
    </div>
  );
}

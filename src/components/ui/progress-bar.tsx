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
  // 목표를 넘기거나 목표가 0이어도 막대가 넘치거나 깨지지 않게 한다.
  const filled = max > 0 ? Math.min(Math.max(value, 0), max) : 0;

  return (
    <div
      {...(label
        ? {
            role: "progressbar",
            "aria-label": label,
            "aria-valuenow": filled,
            "aria-valuetext": `${value} / ${max}`,
            "aria-valuemin": 0,
            "aria-valuemax": max,
          }
        : { "aria-hidden": true })}
      className={cn("w-full rounded-full bg-surface-container overflow-hidden", heights[size])}
    >
      <div
        className={cn("h-full rounded-full", barClassName)}
        style={{ width: max > 0 ? `${(filled / max) * 100}%` : 0 }}
      />
    </div>
  );
}

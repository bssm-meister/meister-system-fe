import { cn } from "@/lib/cn";

type RadioCardProps = Omit<React.ComponentProps<"input">, "type" | "size"> & {
  label: string;
  size?: "sm" | "md";
};

/** 테두리가 있는 라디오 선택지. 고르면 카드 전체가 강조된다. */
export function RadioCard({ label, size = "md", className, ...props }: RadioCardProps) {
  return (
    <label
      className={cn(
        "flex items-center py-gutter-sm rounded-md border font-label whitespace-nowrap cursor-pointer transition-colors duration-state-change",
        "border-outline-variant/60 text-on-surface-variant",
        "has-checked:border-primary/40 has-checked:bg-primary-soft has-checked:text-primary",
        size === "md"
          ? "gap-gutter-sm px-gutter-md min-h-11 text-label-lg bg-surface-container-lowest hover:bg-surface-container-low"
          : "justify-center gap-gutter-xs px-gutter-sm min-h-10 max-lg:min-h-11 text-label-md bg-surface-container-low hover:bg-surface-container",
        className,
      )}
    >
      <input type="radio" className="text-primary focus:ring-primary" {...props} />
      {label}
    </label>
  );
}

import { cn } from "@/lib/cn";

type SwitchProps = Omit<
  React.ComponentProps<"button">,
  "role" | "onChange" | "onClick" | "type" | "className"
> & {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
};

export function Switch({ checked, onCheckedChange, ...props }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-state-change",
        // 보이는 크기는 그대로 두고 누를 수 있는 자리만 넓힌다.
        "before:absolute before:-inset-x-1.5 before:-inset-y-3 before:content-['']",
        "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        checked ? "bg-primary" : "bg-surface-container-highest",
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

import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

type StepperProps = {
  label: string;
  items: string[];
  /** 0부터 세는 현재 단계 */
  current: number;
};

export function Stepper({ label, items, current }: StepperProps) {
  return (
    <ol
      aria-label={label}
      className="flex items-center gap-1 max-md:py-gutter-xs md:grid md:grid-cols-3 md:gap-gutter-sm"
    >
      {items.map((item, index) => {
        const done = index < current;
        const active = index === current;
        const last = index === items.length - 1;

        return (
          <li
            key={item}
            aria-current={active ? "step" : undefined}
            className={cn(
              "flex items-center gap-1 md:flex-wrap md:gap-gutter-xs",
              !last && "max-md:flex-1",
            )}
          >
            <span
              className={cn(
                "w-5 h-5 md:w-6 md:h-6 rounded-full inline-flex items-center justify-center shrink-0 font-label text-label-sm md:text-label-md tabular-nums",
                done && "bg-success text-on-success md:bg-primary md:text-on-primary",
                active && "bg-primary text-on-primary",
                !done && !active && "bg-surface-container-high text-on-surface-variant",
              )}
            >
              {done ? (
                <>
                  <Icon name="check" className="text-[13px] md:text-[16px]" />
                  <span className="sr-only">완료</span>
                </>
              ) : (
                index + 1
              )}
            </span>
            <span
              className={cn(
                "font-label text-label-md whitespace-nowrap md:order-last md:w-full",
                active ? "text-on-surface" : "text-on-surface-variant",
              )}
            >
              {item}
            </span>
            {last ? null : (
              <span
                aria-hidden="true"
                className={cn(
                  "flex-1 h-px md:h-0.5 max-md:mx-1",
                  done && "bg-success/50 md:bg-primary",
                  active && "bg-outline-variant md:bg-primary/40",
                  !done && !active && "bg-outline-variant md:bg-outline-variant/50",
                )}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

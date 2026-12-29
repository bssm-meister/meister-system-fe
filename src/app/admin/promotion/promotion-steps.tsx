import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

export type PromotionStep = {
  label: string;
  done: boolean;
  /** 아직 열 수 없으면 그 이유 */
  blockedBy?: string | null;
};

type PromotionStepsProps = {
  steps: PromotionStep[];
  current: number;
  onSelect: (index: number) => void;
};

/** 앞 단계를 마쳐야 다음 단계가 열리는 순서 표시 */
export function PromotionSteps({ steps, current, onSelect }: PromotionStepsProps) {
  return (
    <ol aria-label="진급 순서" className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-xs lg:gap-gutter-sm">
      {steps.map((step, index) => {
        const isCurrent = index === current;
        return (
          <li key={step.label} className="flex">
            <button
              type="button"
              aria-current={isCurrent ? "step" : undefined}
              disabled={Boolean(step.blockedBy)}
              onClick={() => onSelect(index)}
              className={cn(
                "w-full min-h-14 px-gutter-sm lg:px-gutter-md py-gutter-sm rounded-md border flex items-center gap-gutter-sm text-left transition-colors duration-state-change",
                "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary",
                isCurrent
                  ? "border-primary bg-primary-soft"
                  : "border-outline-variant/50 bg-surface-container-lowest enabled:hover:bg-surface-container-low",
                "disabled:bg-surface-container-low disabled:cursor-not-allowed",
              )}
            >
              <span
                className={cn(
                  "w-7 h-7 rounded-full flex items-center justify-center shrink-0 font-label text-label-md tabular-nums",
                  step.done
                    ? "bg-success-container text-on-success-container"
                    : isCurrent
                      ? "bg-primary text-on-primary"
                      : "bg-surface-container-high text-on-surface-variant",
                )}
              >
                {step.done ? <Icon name="check" className="text-[16px]" /> : index + 1}
              </span>
              <span className="flex flex-col min-w-0">
                <span
                  className={cn(
                    "font-label text-label-lg",
                    step.blockedBy ? "text-on-surface-variant" : "text-on-surface",
                  )}
                >
                  {step.label}
                </span>
                <span className="font-body text-body-sm text-on-surface-variant">
                  {step.blockedBy ?? (step.done ? "완료" : isCurrent ? "진행 중" : "할 수 있음")}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

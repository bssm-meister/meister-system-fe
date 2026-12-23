import { cn } from "@/lib/cn";

const tones = {
  pending: "bg-pending-container text-on-pending-container",
  info: "bg-info-container text-on-info-container",
  success: "bg-success-container text-on-success-container",
  warning: "bg-warning-container text-on-warning-container",
  error: "bg-error-container text-on-error-container",
  appeal: "bg-appeal-container text-on-appeal-container",
  primary: "bg-primary-soft text-primary",
  primarySoft: "bg-primary-soft text-on-primary-soft",
  secondary: "bg-secondary-container text-on-secondary-container",
  serenity: "bg-serenity/30 text-on-serenity dark:text-serenity",
  neutral: "bg-surface-container text-on-surface-variant",
  plain: "bg-surface-container text-on-surface",
};

export type BadgeTone = keyof typeof tones;

type BadgeProps = React.ComponentProps<"span"> & {
  tone: BadgeTone;
  /** sm은 모바일 목록에 쓴다 */
  size?: "sm" | "md";
};

export function Badge({ tone, size = "md", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-gutter-sm rounded-sm font-label",
        size === "sm"
          ? "py-0.5 text-label-sm shrink-0 whitespace-nowrap"
          : "py-gutter-xs text-label-md",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

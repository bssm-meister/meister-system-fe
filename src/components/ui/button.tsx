import { DialogButton, DialogCloseButton } from "@/components/dialogs/dialog-button";
import type { DialogId } from "@/components/dialogs/registry";
import { cn } from "@/lib/cn";

const variants = {
  primary: "bg-primary text-on-primary hover:bg-primary/90",
  neutral: "bg-secondary-container text-on-secondary-container hover:bg-secondary-container/80",
  secondary:
    "border border-outline-variant/50 bg-surface-container-lowest text-on-surface hover:bg-surface-container",
  tonal: "bg-primary-soft text-primary hover:bg-primary/15",
  text: "text-primary hover:bg-primary-soft",
  destructive: "bg-error text-on-error hover:bg-error/90 focus-visible:ring-error",
  dangerText: "text-error hover:bg-error-container/50 focus-visible:ring-error",
};

const sizes = {
  sm: "px-gutter-sm py-gutter-xs min-h-9",
  compact: "px-gutter-md py-gutter-sm min-h-10",
  md: "px-gutter-lg py-gutter-sm min-h-10",
  cta: "px-gutter-lg py-gutter-sm min-h-11",
  lg: "px-gutter-lg py-gutter-sm min-h-12",
};

/** 손가락으로 누르는 화면에서는 버튼을 더 크게 둔다. */
const touchHeights: Partial<Record<keyof typeof sizes, string>> = {
  sm: "max-lg:min-h-11",
  compact: "max-lg:min-h-11",
  md: "max-lg:min-h-11",
};

const labels = {
  sm: "text-label-sm",
  md: "text-label-md",
  lg: "text-label-lg",
};

export type ButtonVariant = keyof typeof variants;

type ButtonStyle = {
  variant?: ButtonVariant;
  size?: keyof typeof sizes;
  label?: keyof typeof labels;
  pill?: boolean;
  /** 모바일에서 제목 옆에 놓일 만큼 작게 만든다 */
  smallOnMobile?: boolean;
  className?: string;
};

export function buttonClass({
  variant = "primary",
  size = "md",
  label = "lg",
  pill = false,
  smallOnMobile = false,
  className,
}: ButtonStyle = {}) {
  return cn(
    "inline-flex items-center justify-center whitespace-nowrap font-label transition-colors duration-state-change",
    "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2",
    "disabled:cursor-not-allowed disabled:opacity-50",
    variant !== "destructive" && variant !== "dangerText" && "focus-visible:ring-primary",
    pill ? "rounded-full" : "rounded-md",
    variants[variant],
    sizes[size],
    labels[label],
    smallOnMobile ? "max-lg:min-h-10" : touchHeights[size],
    smallOnMobile &&
      "gap-gutter-xs max-lg:px-gutter-sm max-lg:py-gutter-xs max-lg:rounded-sm max-lg:text-label-md",
    className,
  );
}

type ButtonProps = Omit<React.ComponentProps<"button">, "className"> &
  ButtonStyle & {
    /** 눌렀을 때 열 다이얼로그 */
    dialog?: DialogId;
    /** 눌렀을 때 현재 다이얼로그를 닫는다 */
    closesDialog?: boolean;
  };

export function Button({
  variant,
  size,
  label,
  pill,
  smallOnMobile,
  className,
  dialog,
  closesDialog,
  type = "button",
  ...props
}: ButtonProps) {
  const classes = buttonClass({ variant, size, label, pill, smallOnMobile, className });

  if (dialog) return <DialogButton dialog={dialog} className={classes} {...props} />;
  if (closesDialog) return <DialogCloseButton className={classes} {...props} />;
  return <button type={type} className={classes} {...props} />;
}

import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

/** 교사 화면의 입력 폼들이 함께 쓰는 부품 */

export const fieldClass =
  "w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20";

type FieldProps = {
  label: string;
  /** 입력 요소의 id */
  htmlFor: string;
  className?: string;
  children: React.ReactNode;
};

export function Field({ label, htmlFor, className, children }: FieldProps) {
  return (
    <div className={cn("flex flex-col gap-gutter-xs min-w-0", className)}>
      <label htmlFor={htmlFor} className="font-label text-label-md text-on-surface">
        {label}
      </label>
      {children}
    </div>
  );
}

/** 입력이나 저장이 잘못되었을 때 폼 위에 보이는 오류. children에는 바로잡는 버튼을 넣는다. */
export function FormError({ message, children }: { message: string; children?: React.ReactNode }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
    >
      <span className="flex-1 min-w-0 flex items-start gap-gutter-sm">
        <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
        <span className="min-w-0 break-words">{message}</span>
      </span>
      {children}
    </div>
  );
}

/** 저장이 끝났음을 화면에 알린다. */
export function DoneNotice({ message }: { message: string }) {
  return (
    <p
      role="status"
      className="rounded-md bg-success-container text-on-success-container px-gutter-md py-gutter-sm font-body text-body-sm tabular-nums"
    >
      {message}
    </p>
  );
}

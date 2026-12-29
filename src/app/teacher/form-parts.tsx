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

/** 저장이 끝났음을 알린다. 목록을 내린 채로도 보이게 화면 위에 붙고, 닫을 때까지 남는다. */
export function DoneNotice({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <div
      role="status"
      className="sticky top-16 lg:top-2 z-10 rounded-md bg-success-container text-on-success-container shadow-md pl-gutter-md pr-gutter-xs py-gutter-xs flex items-center gap-gutter-sm font-body text-body-sm tabular-nums"
    >
      <Icon name="check_circle" className="text-[18px]" />
      <span className="flex-1 min-w-0 break-words">{message}</span>
      <button
        type="button"
        aria-label="안내 닫기"
        onClick={onClose}
        className="w-10 h-10 shrink-0 inline-flex items-center justify-center rounded-full hover:bg-on-success-container/10 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-on-success-container"
      >
        <Icon name="close" className="text-[18px]" />
      </button>
    </div>
  );
}

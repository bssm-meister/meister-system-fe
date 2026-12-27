"use client";

import { Icon } from "@/components/ui/icon";
import { useDialog } from "./dialog-provider";

/**
 * 제출하면 다이얼로그의 onSubmit을 실행하는 폼.
 * - 동기 onSubmit: 기존과 동일하게 즉시 닫는다.
 * - 비동기 onSubmit(Promise): 완료될 때까지 폼 컨트롤을 비활성화하고,
 *   거부(reject) 시 ApiError 메시지를 폼 내부에 인라인으로 표시한다.
 */
export function DialogForm({
  children,
  ...props
}: Omit<React.ComponentProps<"form">, "onSubmit">) {
  const { submit, isSubmitting, submitError } = useDialog();

  return (
    <form
      aria-busy={isSubmitting}
      onSubmit={(event) => {
        event.preventDefault();
        if (isSubmitting) return;
        void submit(new FormData(event.currentTarget));
      }}
      {...props}
    >
      {submitError ? (
        <div
          role="alert"
          className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
        >
          <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
          <span className="min-w-0 break-words">{submitError}</span>
        </div>
      ) : null}
      <fieldset disabled={isSubmitting} className="contents">
        {children}
      </fieldset>
    </form>
  );
}

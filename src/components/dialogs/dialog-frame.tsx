"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "@/components/ui/icon";
import { DialogCloseButton } from "./dialog-button";
import { useDialog } from "./dialog-provider";

type DialogFrameProps = {
  /** 제목 요소의 id */
  labelledBy: string;
  describedBy?: string;
  role?: "dialog" | "alertdialog";
  /** 머리글과 본문이 가장자리까지 닿아야 하면 끄고 안쪽에서 여백을 준다 */
  padded?: boolean;
  className?: string;
  children: React.ReactNode;
};

/** 데스크톱에서는 가운데 다이얼로그, 모바일에서는 아래에서 올라오는 시트로 보인다. */
export function DialogFrame({
  labelledBy,
  describedBy,
  role = "dialog",
  padded = true,
  className,
  children,
}: DialogFrameProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const { close } = useDialog();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      role={role}
      aria-modal="true"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && role === "dialog") close();
      }}
      className={cn(
        "m-auto w-full max-h-[calc(100dvh-48px)] flex flex-col overflow-y-auto bg-surface-container-high text-on-surface shadow-xl",
        "rounded-[28px] animate-dialog-in backdrop:bg-black/[0.32]",
        "max-md:mb-0 max-md:max-w-none! max-md:max-h-[92dvh] max-md:rounded-t-xl max-md:rounded-b-none max-md:bg-surface-container-low max-md:animate-sheet-in",
        // 시트 위쪽의 손잡이
        "max-md:before:absolute max-md:before:top-3 max-md:before:left-1/2 max-md:before:-translate-x-1/2 max-md:before:w-9 max-md:before:h-1 max-md:before:rounded-full max-md:before:bg-outline-variant",
        padded && "p-gutter-lg gap-gutter-md max-md:px-5 max-md:pb-0",
        className,
      )}
    >
      {children}
    </dialog>
  );
}

const iconTones = {
  error: "bg-error-container text-error",
  warning: "bg-warning-container text-on-warning-container",
  success: "bg-success-container text-success",
};

type DialogHeaderProps = {
  /** DialogFrame의 labelledBy와 같은 값 */
  titleId: string;
  title: React.ReactNode;
  /** DialogFrame의 describedBy와 같은 값 */
  descriptionId?: string;
  description?: React.ReactNode;
  /** 확인이나 결과를 알리는 다이얼로그에서 제목 앞에 두는 아이콘 */
  icon?: string;
  tone?: keyof typeof iconTones;
  closable?: boolean;
};

export function DialogHeader({
  titleId,
  title,
  descriptionId,
  description,
  icon,
  tone = "warning",
  closable = true,
}: DialogHeaderProps) {
  return (
    <header className="flex items-start justify-between gap-gutter-md max-md:-mx-5 max-md:px-5 max-md:pb-3 max-md:border-b border-outline-variant/40">
      <div className="flex items-center gap-gutter-sm min-w-0">
        {icon ? (
          <div
            className={cn(
              "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
              iconTones[tone],
            )}
          >
            <Icon name={icon} className="text-[20px]" />
          </div>
        ) : null}
        <div className="flex flex-col gap-gutter-xs min-w-0">
          <h1 id={titleId} className="font-headline text-headline-md text-on-surface text-balance">
            {title}
          </h1>
          {description ? (
            <p
              id={descriptionId}
              className="font-body text-body-sm md:text-body-md text-on-surface-variant text-pretty"
            >
              {description}
            </p>
          ) : null}
        </div>
      </div>
      {closable ? (
        <DialogCloseButton
          aria-label="닫기"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full text-on-surface-variant hover:bg-surface-container-highest transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary shrink-0"
        >
          <Icon name="close" className="text-[20px]" />
        </DialogCloseButton>
      ) : null}
    </header>
  );
}

/** 모바일에서는 버튼들이 폭을 나눠 갖고, 본문이 길어도 시트 아래에 붙어 있다. */
export function DialogFooter({ children }: { children: React.ReactNode }) {
  return (
    <footer
      className={cn(
        "flex items-center justify-end gap-gutter-sm pt-gutter-xs",
        "max-md:sticky max-md:bottom-0 max-md:z-10 max-md:-mx-5 max-md:px-5 max-md:pt-3 max-md:pb-5 max-md:border-t border-outline-variant/40 max-md:bg-surface-container-low",
        "max-md:grid max-md:grid-flow-col max-md:auto-cols-[minmax(max-content,1fr)] max-md:gap-3 max-md:*:min-h-11 max-md:*:px-gutter-sm max-md:*:rounded-sm",
        // 취소 버튼은 모바일에서 바탕을 칠한다
        "max-md:[&>:first-child:not(:last-child)]:bg-secondary-container max-md:[&>:first-child:not(:last-child)]:text-on-secondary-container",
      )}
    >
      {children}
    </footer>
  );
}

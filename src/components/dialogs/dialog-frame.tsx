"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { useDialog } from "./dialog-provider";

type DialogFrameProps = {
  /** 제목 요소의 id */
  labelledBy: string;
  describedBy?: string;
  role?: "dialog" | "alertdialog";
  className?: string;
  children: React.ReactNode;
};

/** 데스크톱에서는 가운데 다이얼로그, 모바일에서는 아래에서 올라오는 시트로 보인다. */
export function DialogFrame({
  labelledBy,
  describedBy,
  role = "dialog",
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
        className,
      )}
    >
      {children}
    </dialog>
  );
}

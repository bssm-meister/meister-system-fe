"use client";

import { createContext, useContext } from "react";
import { useDialog } from "./dialog-provider";
import type { DialogId } from "./registry";

type DialogButtonProps = Omit<React.ComponentProps<"button">, "onClick" | "type"> & {
  dialog: DialogId;
  /** 다이얼로그에 보일 대상 */
  dialogData?: unknown;
};

/** 누르면 등록된 다이얼로그를 여는 버튼 */
export function DialogButton({ dialog, dialogData, ...props }: DialogButtonProps) {
  const { open } = useDialog();
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={() => open(dialog, { data: dialogData })}
      {...props}
    />
  );
}

type DialogFrameContextValue = { onClose: () => void; busy: boolean };

/** 감싸고 있는 DialogFrame을 닫는 방법과 처리 중 여부 */
export const DialogFrameContext = createContext<DialogFrameContextValue | null>(null);

/** 열려 있는 다이얼로그를 닫는 버튼. 처리 중에는 결과를 놓치지 않도록 누를 수 없다. */
export function DialogCloseButton({
  disabled,
  ...props
}: Omit<React.ComponentProps<"button">, "onClick" | "type">) {
  const { close } = useDialog();
  const frame = useContext(DialogFrameContext);
  return (
    <button
      type="button"
      onClick={frame?.onClose ?? close}
      disabled={disabled || frame?.busy}
      {...props}
    />
  );
}

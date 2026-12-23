"use client";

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

/** 열려 있는 다이얼로그를 닫는 버튼 */
export function DialogCloseButton(props: Omit<React.ComponentProps<"button">, "onClick" | "type">) {
  const { close } = useDialog();
  return <button type="button" onClick={close} {...props} />;
}

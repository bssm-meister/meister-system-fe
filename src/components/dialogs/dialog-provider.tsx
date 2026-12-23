"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { dialogRegistry, type DialogId } from "./registry";

type OpenOptions = {
  /** 다이얼로그 안의 폼이 제출되어 닫힌 뒤에 이어서 할 일 */
  onSubmit?: () => void;
};

type DialogContextValue = {
  open: (id: DialogId, options?: OpenOptions) => void;
  close: () => void;
  /** 다이얼로그를 닫고 `open`에 넘긴 onSubmit을 실행한다 */
  submit: () => void;
};

const DialogContext = createContext<DialogContextValue | null>(null);

export function useDialog() {
  const value = useContext(DialogContext);
  if (!value) throw new Error("useDialog는 DialogProvider 안에서만 쓸 수 있습니다.");
  return value;
}

export function DialogProvider({ children }: { children: React.ReactNode }) {
  const [current, setCurrent] = useState<({ id: DialogId } & OpenOptions) | null>(null);
  const open = useCallback(
    (id: DialogId, options?: OpenOptions) => setCurrent({ id, ...options }),
    [],
  );
  const close = useCallback(() => setCurrent(null), []);
  const submit = useCallback(() => {
    setCurrent(null);
    current?.onSubmit?.();
  }, [current]);
  const value = useMemo(() => ({ open, close, submit }), [open, close, submit]);
  const Current = current ? dialogRegistry[current.id] : null;

  return (
    <DialogContext value={value}>
      {children}
      {Current ? <Current key={current?.id} /> : null}
    </DialogContext>
  );
}

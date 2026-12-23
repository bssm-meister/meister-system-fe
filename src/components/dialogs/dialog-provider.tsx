"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { dialogRegistry, type DialogId } from "./registry";

type OpenOptions = {
  /** 다이얼로그에 보일 대상. 다이얼로그 쪽에서 useDialogData로 읽는다. */
  data?: unknown;
  /** 다이얼로그 안의 폼이 제출되어 닫힌 뒤에 이어서 할 일 */
  onSubmit?: (form: FormData) => void;
};

type DialogContextValue = {
  open: (id: DialogId, options?: OpenOptions) => void;
  close: () => void;
  /** 다이얼로그를 닫고 `open`에 넘긴 onSubmit을 실행한다 */
  submit: (form: FormData) => void;
  data?: unknown;
};

const DialogContext = createContext<DialogContextValue | null>(null);

export function useDialog() {
  const value = useContext(DialogContext);
  if (!value) throw new Error("useDialog는 DialogProvider 안에서만 쓸 수 있습니다.");
  return value;
}

/** 다이얼로그를 열 때 넘긴 대상. 넘기지 않았으면 기본값을 쓴다. */
export function useDialogData<T>(fallback: T): T {
  return (useDialog().data as T | undefined) ?? fallback;
}

export function DialogProvider({ children }: { children: React.ReactNode }) {
  const [current, setCurrent] = useState<({ id: DialogId } & OpenOptions) | null>(null);
  const open = useCallback(
    (id: DialogId, options?: OpenOptions) => setCurrent({ id, ...options }),
    [],
  );
  const close = useCallback(() => setCurrent(null), []);
  const submit = useCallback(
    (form: FormData) => {
      setCurrent(null);
      current?.onSubmit?.(form);
    },
    [current],
  );
  const data = current?.data;
  const value = useMemo(() => ({ open, close, submit, data }), [open, close, submit, data]);
  const Current = current ? dialogRegistry[current.id] : null;

  return (
    <DialogContext value={value}>
      {children}
      {Current ? <Current key={current?.id} /> : null}
    </DialogContext>
  );
}

"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { dialogRegistry, type DialogId } from "./registry";

type DialogContextValue = {
  open: (id: DialogId) => void;
  close: () => void;
};

const DialogContext = createContext<DialogContextValue | null>(null);

export function useDialog() {
  const value = useContext(DialogContext);
  if (!value) throw new Error("useDialog는 DialogProvider 안에서만 쓸 수 있습니다.");
  return value;
}

export function DialogProvider({ children }: { children: React.ReactNode }) {
  const [current, setCurrent] = useState<DialogId | null>(null);
  const open = useCallback((id: DialogId) => setCurrent(id), []);
  const close = useCallback(() => setCurrent(null), []);
  const value = useMemo(() => ({ open, close }), [open, close]);
  const Current = current ? dialogRegistry[current] : null;

  return (
    <DialogContext value={value}>
      {children}
      {Current ? <Current key={current} /> : null}
    </DialogContext>
  );
}

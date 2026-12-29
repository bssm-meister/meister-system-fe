import { useEffect } from "react";

/** 켜져 있는 동안 창을 닫거나 새로고침하면 브라우저가 한 번 묻는다. */
export function useUnloadWarning(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [active]);
}

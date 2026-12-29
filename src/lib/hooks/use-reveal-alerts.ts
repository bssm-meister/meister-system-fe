import { type RefObject, useEffect } from "react";

const ALERT = '[role="alert"]';

/** 오류는 폼 맨 위에 나온다. 아래쪽을 보고 있어도 알 수 있게 화면 안으로 옮긴다. */
export function useRevealAlerts(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const reveal = (alert: Element | null | undefined) => alert?.scrollIntoView({ block: "nearest" });

    const observer = new MutationObserver((records) => {
      for (const { type, target, addedNodes } of records) {
        const alert =
          type === "characterData"
            ? target.parentElement?.closest(ALERT)
            : [...addedNodes]
                .filter((node) => node instanceof Element)
                .map((node) => (node.matches(ALERT) ? node : node.querySelector(ALERT)))
                .find(Boolean);
        if (alert) return reveal(alert);
      }
    });
    observer.observe(root, { childList: true, characterData: true, subtree: true });

    // 같은 오류가 다시 나면 화면이 바뀌지 않으므로, 이미 나와 있는 오류를 보여 준다.
    const onSubmit = (event: Event) => {
      const form = event.target;
      if (form instanceof HTMLElement) {
        requestAnimationFrame(() => reveal(form.querySelector(ALERT)));
      }
    };
    root.addEventListener("submit", onSubmit);
    return () => {
      observer.disconnect();
      root.removeEventListener("submit", onSubmit);
    };
  }, [ref]);
}

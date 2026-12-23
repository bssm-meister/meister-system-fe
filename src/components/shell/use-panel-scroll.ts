"use client";

import { useRef } from "react";

/**
 * 모바일에서는 상세 패널이 목록 아래에 있어, 카드를 고르면 패널이 보이는 곳까지 화면을 옮긴다.
 * 고른 항목으로 패널이 다시 그려진 뒤에 옮기려고 다음 프레임까지 기다린다.
 */
export function usePanelScroll() {
  const panelRef = useRef<HTMLElement>(null);

  function scrollToPanel() {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() =>
      panelRef.current?.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start",
      }),
    );
  }

  return { panelRef, scrollToPanel };
}

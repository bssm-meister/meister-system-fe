"use client";

import { useEffect } from "react";

/** 숫자 칸에 커서를 둔 채 휠을 굴리면 값이 바뀐다. 점수가 모르는 새 바뀌지 않게 커서를 뺀다. */
export function NumberWheelGuard() {
  useEffect(() => {
    const release = (event: WheelEvent) => {
      const field = event.target;
      if (
        field instanceof HTMLInputElement &&
        field.type === "number" &&
        field === document.activeElement
      ) {
        field.blur();
      }
    };
    document.addEventListener("wheel", release, { passive: true });
    return () => document.removeEventListener("wheel", release);
  }, []);

  return null;
}

/**
 * 키보드로 메뉴를 건너뛰는 단추. 떠난 화면도 숨은 채 남아 있어 id 대신 지금 보이는 본문을 찾는다.
 */
export function SkipLink() {
  return (
    <nav aria-label="바로가기">
      <button
        type="button"
        onClick={() => {
          const main = [...document.querySelectorAll("main")].find((item) => item.checkVisibility());
          if (!main) return;
          main.tabIndex = -1;
          main.focus();
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-gutter-md focus:py-gutter-sm focus:rounded-sm focus:bg-primary focus:text-on-primary font-label text-label-lg"
      >
        본문 바로가기
      </button>
    </nav>
  );
}

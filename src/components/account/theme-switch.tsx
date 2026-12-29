"use client";

import { useSyncExternalStore } from "react";
import { getTheme, setTheme, subscribeTheme } from "@/lib/theme";

export function ThemeSwitch() {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => "system");

  return (
    <select
      aria-label="화면 테마"
      value={theme}
      onChange={(event) => {
        const value = event.target.value;
        setTheme(value === "light" || value === "dark" ? value : "system");
      }}
      className="min-h-10 shrink-0 rounded-md border-outline-variant bg-surface-container-lowest pl-gutter-sm font-label text-label-md text-on-surface focus:ring-primary cursor-pointer"
    >
      <option value="system">시스템 설정</option>
      <option value="light">라이트</option>
      <option value="dark">다크</option>
    </select>
  );
}

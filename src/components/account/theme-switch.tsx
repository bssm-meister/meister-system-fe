"use client";

import { useSyncExternalStore } from "react";
import { Switch } from "@/components/ui/switch";
import { getTheme, setTheme, subscribeTheme } from "@/lib/theme";

export function ThemeSwitch() {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => "light");

  return (
    <Switch
      aria-label="다크 모드"
      checked={theme === "dark"}
      onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
    />
  );
}

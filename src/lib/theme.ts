export type Theme = "system" | "light" | "dark";

const STORAGE_KEY = "theme";
const CHANGE_EVENT = "themechange";

/** 첫 화면부터 모든 경로에 적용한다. 사용자 선택과 실제 표시 색상을 구분한다. */
export const themeScript = `
(() => {
  const root = document.documentElement;
  const dark = window.matchMedia("(prefers-color-scheme: dark)");
  function apply() {
    const choice = root.dataset.themePreference;
    const system = dark.matches ? "dark" : "light";
    root.dataset.theme = choice === "system" ? system : choice;
  }
  function restore() {
    let saved;
    try { saved = localStorage.getItem("${STORAGE_KEY}"); } catch {}
    root.dataset.themePreference = saved === "light" || saved === "dark" ? saved : "system";
    window.dispatchEvent(new Event("${CHANGE_EVENT}"));
  }
  window.addEventListener("${CHANGE_EVENT}", apply);
  restore();
  dark.addEventListener("change", apply);
  window.addEventListener("storage", (event) => {
    if (event.key === "${STORAGE_KEY}" || event.key === null) restore();
  });
})();`;

export function getTheme(): Theme {
  const choice = document.documentElement.dataset.themePreference;
  return choice === "light" || choice === "dark" ? choice : "system";
}

export function setTheme(theme: Theme) {
  document.documentElement.dataset.themePreference = theme;
  try {
    if (theme === "system") localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // 저장소를 쓸 수 없으면 이번 화면에만 적용한다.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribeTheme(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

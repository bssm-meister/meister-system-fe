import assert from "node:assert/strict";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { themeScript } from "../src/lib/theme.ts";

function loadTheme(saved: string | null, matches: boolean) {
  const dataset: Record<string, string> = {};
  const media = Object.assign(new EventTarget(), { matches });
  const window = Object.assign(new EventTarget(), {
    matchMedia: (query: string) => {
      assert.equal(query, "(prefers-color-scheme: dark)");
      return media;
    },
  });
  runInNewContext(themeScript, {
    document: { documentElement: { dataset } },
    window,
    Event,
    localStorage: { getItem: () => saved },
  });
  return {
    dataset,
    changeSystem(dark: boolean) {
      media.matches = dark;
      media.dispatchEvent(new Event("change"));
    },
  };
}

test("저장한 테마가 없으면 첫 화면과 이후 변경에 시스템 설정을 적용한다", () => {
  const { dataset, changeSystem } = loadTheme(null, true);
  assert.equal(dataset.theme, "dark");
  changeSystem(false);
  assert.equal(dataset.theme, "light");
  changeSystem(true);
  assert.equal(dataset.theme, "dark");
});

test("직접 고른 화면 모드는 유지하고 유효하지 않은 값은 시스템 설정으로 처리한다", () => {
  const { dataset, changeSystem } = loadTheme("light", true);
  assert.equal(dataset.theme, "light");
  changeSystem(false);
  changeSystem(true);
  assert.equal(dataset.theme, "light");
  assert.equal(loadTheme("dark", false).dataset.theme, "dark");
  assert.equal(loadTheme("unknown", true).dataset.theme, "dark");
});

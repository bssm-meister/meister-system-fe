import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import {
  clearStoredYears,
  fallbackSchoolYear,
  pickCurrentYear,
  readStoredYear,
  writeStoredYear,
} from "../src/lib/api/academic-year-selection.ts";
import type { YearView } from "../src/lib/api/types.ts";

const year = (value: number, status: YearView["status"], isActivated = false): YearView => ({
  year: value,
  status,
  is_activated: isActivated,
  created_at: null,
});

beforeEach(() => {
  const store = new Map<string, string>();
  Object.assign(globalThis, {
    window: {
      sessionStorage: {
        get length() {
          return store.size;
        },
        key: (index: number) => [...store.keys()][index] ?? null,
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => store.set(key, value),
        removeItem: (key: string) => store.delete(key),
      },
    },
  });
});

afterEach(() => {
  Reflect.deleteProperty(globalThis, "window");
});

test("고른 학년도는 고른 사람에게만 돌아오고, 지우면 누구에게도 남지 않는다", () => {
  writeStoredYear("teacher", 2025);
  writeStoredYear("student", 2024);
  window.sessionStorage.setItem("other", "그대로");
  assert.equal(readStoredYear("teacher"), 2025);
  assert.equal(readStoredYear("student"), 2024);
  assert.equal(readStoredYear("admin"), null);
  clearStoredYears();
  assert.equal(readStoredYear("teacher"), null);
  assert.equal(readStoredYear("student"), null);
  assert.equal(window.sessionStorage.getItem("other"), "그대로");
});

test("잘못 저장된 학년도는 쓰지 않는다", () => {
  for (const raw of ["x", "0", "20.5", "99999"]) {
    window.sessionStorage.setItem("meister_selected_year:teacher", raw);
    assert.equal(readStoredYear("teacher"), null);
  }
});

test("학년도는 한국 시각으로 3월에 바뀐다", () => {
  assert.equal(fallbackSchoolYear(new Date("2027-02-28T14:59:59Z")), 2026);
  assert.equal(fallbackSchoolYear(new Date("2027-02-28T15:00:00Z")), 2027);
});

test("올해 학년도는 운영 중인 해이고, 알 수 없으면 날짜로 정한다", () => {
  // 다음 학년도를 미리 만들어 두어도 운영 중인 해가 올해다.
  assert.equal(pickCurrentYear([year(2027, "GRACE_PERIOD"), year(2026, "ACTIVE")], 2027), 2026);
  assert.equal(pickCurrentYear([year(2026, "CLOSED", true), year(2025, "CLOSED")], 2025), 2026);
  assert.equal(pickCurrentYear([year(2026, "CLOSED"), year(2025, "CLOSED")], 2025), 2025);
  assert.equal(pickCurrentYear([year(2025, "CLOSED")], 2026), 2025);
  assert.equal(pickCurrentYear([], 2026), 2026);
});

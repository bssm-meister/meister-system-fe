import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import {
  clearSelectedYear,
  pickCurrentYear,
  readSelectedYear,
  schoolYearOf,
  writeSelectedYear,
} from "../src/lib/academic-year.ts";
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

test("고른 학년도는 고른 사람에게만 돌아온다", () => {
  writeSelectedYear("teacher", 2025);
  assert.equal(readSelectedYear("teacher"), 2025);
  assert.equal(readSelectedYear("student"), null);
  clearSelectedYear();
  assert.equal(readSelectedYear("teacher"), null);
});

test("예전 형식이나 잘못된 값으로 저장된 학년도는 쓰지 않는다", () => {
  for (const raw of ["2025", "x", '{"user":"teacher","year":"2025"}', '{"user":"teacher","year":0}']) {
    window.sessionStorage.setItem("meister_selected_year", raw);
    assert.equal(readSelectedYear("teacher"), null);
  }
});

test("학년도는 한국 시각으로 3월에 바뀐다", () => {
  assert.equal(schoolYearOf(new Date("2027-02-28T14:59:59Z")), 2026);
  assert.equal(schoolYearOf(new Date("2027-02-28T15:00:00Z")), 2027);
});

test("올해 학년도는 운영 중인 해이고, 알 수 없으면 날짜로 정한다", () => {
  // 다음 학년도를 미리 만들어 두어도 운영 중인 해가 올해다.
  assert.equal(pickCurrentYear([year(2027, "GRACE_PERIOD"), year(2026, "ACTIVE")], 2027), 2026);
  assert.equal(pickCurrentYear([year(2026, "CLOSED", true), year(2025, "CLOSED")], 2025), 2026);
  assert.equal(pickCurrentYear([year(2026, "CLOSED"), year(2025, "CLOSED")], 2025), 2025);
  assert.equal(pickCurrentYear([year(2025, "CLOSED")], 2026), 2025);
  assert.equal(pickCurrentYear([], 2026), 2026);
});

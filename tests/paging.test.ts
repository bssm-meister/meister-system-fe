import assert from "node:assert/strict";
import { test } from "node:test";
import { fetchAllPages } from "../src/lib/api/paging.ts";

const rows = Array.from({ length: 237 }, (_, index) => ({ id: index + 1 }));
const slice = (page: number, size: number) => rows.slice((page - 1) * size, page * size);
const options = { key: (row: { id: number }) => row.id };

test("100건이 넘는 목록을 끝까지 가져온다", async () => {
  const res = await fetchAllPages(
    async (page, size) => ({ items: slice(page, size), total: rows.length }),
    options,
  );
  assert.equal(res.items.length, 237);
  assert.equal(res.truncated, false);
});

test("전체 개수를 모르면 덜 찬 페이지에서 멈춘다", async () => {
  let calls = 0;
  const res = await fetchAllPages(async (page, size) => {
    calls += 1;
    return { items: slice(page, size) };
  }, options);
  assert.equal(res.total, 237);
  assert.equal(calls, 3);
});

test("서버가 page를 무시해도 같은 항목을 겹쳐 세거나 계속 부르지 않는다", async () => {
  let calls = 0;
  const res = await fetchAllPages(async () => {
    calls += 1;
    return { items: slice(1, 100), total: 237 };
  }, options);
  assert.equal(res.items.length, 100);
  assert.equal(calls, 2);
});

test("상한을 넘으면 일부만 가져왔다고 알린다", async () => {
  const res = await fetchAllPages(
    async (page, size) => ({ items: slice(page, size), total: rows.length }),
    { ...options, maxPages: 2 },
  );
  assert.equal(res.items.length, 200);
  assert.equal(res.total, 237);
  assert.equal(res.truncated, true);
});

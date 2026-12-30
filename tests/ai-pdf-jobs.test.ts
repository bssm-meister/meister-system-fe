import assert from "node:assert/strict";
import { test } from "node:test";
import {
  mergeCriteriaDrafts,
  parseStoredPdfJobs,
  pdfFileError,
} from "../src/components/dialogs/ai-criteria-pdf-helpers.ts";
import type { GeneratedCriteriaDraft } from "../src/lib/api/endpoints/ai.ts";

test("이어받을 PDF 분석은 여러 개를 읽고, 하나만 적던 예전 형식도 읽는다", () => {
  assert.deepEqual(parseStoredPdfJobs('[{"jobId":"a","grade":1},{"jobId":"b","grade":2}]'), [
    { jobId: "a", grade: 1 },
    { jobId: "b", grade: 2 },
  ]);
  assert.deepEqual(parseStoredPdfJobs('{"jobId":"a","grade":3}'), [{ jobId: "a", grade: 3 }]);
  assert.deepEqual(parseStoredPdfJobs('[{"grade":1},null,{"jobId":"c"}]'), [
    { jobId: "c", grade: 0 },
  ]);
  for (const raw of [null, "", "null", "[]", "{깨진 값"]) {
    assert.deepEqual(parseStoredPdfJobs(raw), []);
  }
});

test("PDF 여러 개의 초안은 쪽수를 더하고 같은 경고는 한 번만 남긴다", () => {
  const draft = (pages: number, warnings: string[], names: string[]) =>
    ({
      year: 2026,
      extracted_pages: pages,
      warnings,
      items: names.map((name) => ({ name })),
    }) as unknown as GeneratedCriteriaDraft;
  const merged = mergeCriteriaDrafts([
    draft(3, ["영역 확인"], ["가"]),
    draft(4, ["영역 확인", "점수 확인"], ["나", "다"]),
  ]);
  assert.equal(merged.extracted_pages, 7);
  assert.deepEqual(merged.warnings, ["영역 확인", "점수 확인"]);
  assert.deepEqual(
    merged.items.map((item) => item.name),
    ["가", "나", "다"],
  );
});

test("PDF가 아니거나 10MB를 넘는 파일은 올리기 전에 알린다", () => {
  const limit = 10 * 1024 * 1024;
  assert.equal(pdfFileError({ name: "규정.PDF", size: limit }), null);
  assert.match(pdfFileError({ name: "규정.pdf", size: limit + 1 }) ?? "", /10MB/);
  assert.match(pdfFileError({ name: "규정.hwp", size: 10 }) ?? "", /\.pdf/);
});

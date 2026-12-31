import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { criteriaPdfName, criteriaPdfs, findCriteriaPdf } from "../src/lib/criteria-pdf.ts";

test("등록한 기준 PDF가 실제로 있고 다른 학년도 것을 대신 보이지 않는다", () => {
  for (const pdf of criteriaPdfs) {
    assert.ok(fs.existsSync(path.resolve(import.meta.dirname, `../public${pdf.url}`)));
  }
  assert.equal(findCriteriaPdf(2025, 1), null);
  assert.equal(
    criteriaPdfName(findCriteriaPdf(2026, 2)!),
    "2026학년도 마이스터 역량 인증제 세부 기준(2학년).pdf",
  );
});

import assert from "node:assert/strict";
import test from "node:test";
import { buildXlsxBytes } from "../src/lib/xlsx.ts";

test("buildXlsxBytes produces valid ZIP header and sheet XML", () => {
  const bytes = buildXlsxBytes(
    [
      ["시스템 번호", "학번", "이름"],
      [1, "1101", "홍길동 & <테스트>"],
    ],
    "2026학년도",
  );
  // ZIP local file header magic PK\x03\x04 and End of Central Directory PK\x05\x06
  assert.equal(bytes[0], 0x50);
  assert.equal(bytes[1], 0x4b);
  assert.equal(bytes[2], 0x03);
  assert.equal(bytes[3], 0x04);

  const text = new TextDecoder().decode(bytes);
  assert.match(text, /xl\/worksheets\/sheet1\.xml/);
  assert.match(text, /홍길동 &amp; &lt;테스트&gt;/);
  assert.match(text, /<c r="A2"><v>1<\/v><\/c>/);
});

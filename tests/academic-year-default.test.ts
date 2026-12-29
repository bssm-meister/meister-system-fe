import assert from "node:assert/strict";
import test from "node:test";
import { resolveAcademicYearSelection } from "../src/lib/api/academic-year-selection.ts";
import type { YearView } from "../src/lib/api/types.ts";

const years: YearView[] = [
  { year: 2027, status: "GRACE_PERIOD", is_activated: false, created_at: null },
  { year: 2026, status: "ACTIVE", is_activated: true, created_at: null },
  { year: 2025, status: "CLOSED", is_activated: false, created_at: null },
];

test("initial entry selects ACTIVE year for student, teacher, and admin", () => {
  for (const role of ["student", "teacher", "admin"] as const) {
    const res = resolveAcademicYearSelection(years, null, role, 2026);
    assert.equal(res.selectedYear, 2026);
  }
});

test("student hides GRACE_PERIOD years when ACTIVE/CLOSED years exist", () => {
  const res = resolveAcademicYearSelection(years, null, "student", 2026);
  assert.deepEqual(
    res.visibleItems.map((y) => y.year),
    [2026, 2025],
  );
  // Even if an old stored 2027 existed, student cannot select GRACE_PERIOD 2027
  const withStored = resolveAcademicYearSelection(years, 2027, "student", 2026);
  assert.equal(withStored.selectedYear, 2026);
});

test("teacher and admin keep GRACE_PERIOD in options while defaulting to ACTIVE", () => {
  const res = resolveAcademicYearSelection(years, null, "teacher", 2026);
  assert.deepEqual(
    res.visibleItems.map((y) => y.year),
    [2027, 2026, 2025],
  );
  assert.equal(res.selectedYear, 2026);
});

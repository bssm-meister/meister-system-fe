import type { Metadata } from "next";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { StudentRoster } from "./student-roster";

export const metadata: Metadata = { title: "담당 학생" };

export default function TeacherStudentsPage() {
  return (
    <main className="flex-1 min-w-0 p-gutter-lg flex flex-col gap-gutter-lg">
      <div className="flex flex-col gap-gutter-sm">
        <nav
          aria-label="경로"
          className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant"
        >
          <span>교사</span>
          <span aria-hidden="true">›</span>
          <span className="text-on-surface">담당 학생</span>
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-md">
            <h1 className="font-headline text-headline-lg text-on-surface">담당 학생</h1>
            <SegmentedTabs
              label="집계 기준"
              size="lg"
              items={[{ label: "당해 학년도" }, { label: "3년 누적" }]}
            />
          </div>
          <span className="font-label text-label-md text-on-surface-variant tabular-nums">
            2학년 1반 · 재학생 28명
          </span>
        </div>
      </div>
      <StudentRoster />
    </main>
  );
}

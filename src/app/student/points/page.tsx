import type { Metadata } from "next";
import { Suspense } from "react";
import { StudentPointsView } from "./student-points-view";

export const metadata: Metadata = { title: "상벌점" };

export default function StudentPointsPage() {
  return (
    <Suspense fallback={<div className="p-gutter-lg font-body text-body-md text-on-surface-variant">불러오는 중...</div>}>
      <StudentPointsView />
    </Suspense>
  );
}

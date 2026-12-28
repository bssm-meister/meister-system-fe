import type { Metadata } from "next";
import { Suspense } from "react";
import { PointsWorkspace } from "@/app/teacher/points/points-workspace";

export const metadata: Metadata = { title: "상벌점 관리" };

export default function AdminPointsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-gutter-lg font-body text-body-md text-on-surface-variant">
          불러오는 중...
        </div>
      }
    >
      <PointsWorkspace breadcrumbRoot="관리자" />
    </Suspense>
  );
}

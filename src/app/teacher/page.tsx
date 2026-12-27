import { Suspense } from "react";
import type { Metadata } from "next";
import { PageMain } from "@/components/shell/page-layout";
import { TeacherDashboardClient } from "./teacher-dashboard-client";

export const metadata: Metadata = { title: "대시보드" };

export default function TeacherDashboardPage() {
  return (
    <PageMain>
      <Suspense fallback={<div className="p-gutter-lg text-on-surface-variant">불러오는 중...</div>}>
        <TeacherDashboardClient />
      </Suspense>
    </PageMain>
  );
}

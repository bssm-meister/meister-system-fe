import type { Metadata } from "next";
import { Suspense } from "react";
import { SplitPage } from "@/components/shell/page-layout";
import { DashboardSkeleton, StudentDashboard } from "./student-dashboard";

export const metadata: Metadata = { title: "내 현황" };

export default function StudentDashboardPage() {
  return (
    <SplitPage className="max-lg:bg-surface-container-low max-lg:-mb-24 max-lg:pb-24">
      <Suspense fallback={<DashboardSkeleton />}>
        <StudentDashboard />
      </Suspense>
    </SplitPage>
  );
}

import { Suspense } from "react";
import type { Metadata } from "next";
import { SplitPage } from "@/components/shell/page-layout";
import { EvidenceWorkspace } from "./evidence-workspace";

export const metadata: Metadata = { title: "내 현황" };

export default function StudentDashboardPage() {
  return (
    <SplitPage className="max-lg:bg-surface-container-low max-lg:-mb-24 max-lg:pb-24">
      <Suspense fallback={<DashboardSkeleton />}>
        <EvidenceWorkspace />
      </Suspense>
    </SplitPage>
  );
}

function DashboardSkeleton() {
  return (
    <div role="status" className="w-full p-gutter-lg flex flex-col gap-gutter-md">
      <span className="sr-only">인증 현황을 불러오는 중입니다.</span>
      <div className="h-10 w-72 rounded-md bg-surface-container-high" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-md">
        <div className="h-36 rounded-lg bg-surface-container-lowest" />
        <div className="h-36 rounded-lg bg-surface-container-lowest" />
        <div className="h-36 rounded-lg bg-surface-container-lowest" />
      </div>
    </div>
  );
}

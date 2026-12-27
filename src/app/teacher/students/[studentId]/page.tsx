import { Suspense } from "react";
import type { Metadata } from "next";
import { PageMain } from "@/components/shell/page-layout";
import { StudentDetailClient } from "./student-detail-client";

export const metadata: Metadata = { title: "학생 상세" };

export default function StudentDetailPage({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  return (
    <PageMain>
      <Suspense fallback={<DetailSkeleton />}>
        <StudentDetailLoader params={params} />
      </Suspense>
    </PageMain>
  );
}

async function StudentDetailLoader({ params }: { params: Promise<{ studentId: string }> }) {
  const { studentId } = await params;
  return <StudentDetailClient studentId={Number(studentId)} />;
}

function DetailSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-gutter-md">
      <span className="sr-only">학생 정보를 불러오는 중입니다.</span>
      <div className="h-12 w-64 rounded-md bg-surface-container-high" />
      <div className="h-80 rounded-md lg:rounded-lg bg-surface-container-lowest" />
    </div>
  );
}

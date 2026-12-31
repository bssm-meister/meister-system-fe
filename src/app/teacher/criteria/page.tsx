import type { Metadata } from "next";
import { Suspense } from "react";
import { CriteriaGuide } from "@/components/criteria/criteria-guide";

export const metadata: Metadata = { title: "인증 기준" };

export default function TeacherCriteriaPage() {
  return (
    <Suspense fallback={<div className="p-gutter-lg font-body text-body-md text-on-surface-variant">불러오는 중...</div>}>
      <CriteriaGuide />
    </Suspense>
  );
}

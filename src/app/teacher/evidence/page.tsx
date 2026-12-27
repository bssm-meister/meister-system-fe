import { Suspense } from "react";
import type { Metadata } from "next";
import { SplitPage } from "@/components/shell/page-layout";
import { EvidenceReview } from "./evidence-review";

export const metadata: Metadata = { title: "증빙 심사" };

export default function TeacherEvidencePage() {
  return (
    <SplitPage>
      <Suspense fallback={<div className="p-gutter-lg text-on-surface-variant">불러오는 중...</div>}>
        <EvidenceReview />
      </Suspense>
    </SplitPage>
  );
}

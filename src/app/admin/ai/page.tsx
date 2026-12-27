import { Suspense } from "react";
import type { Metadata } from "next";
import { PageMain } from "@/components/shell/page-layout";
import { AiAnalysis } from "./ai-analysis";

export const metadata: Metadata = { title: "AI 분석" };

export default function AdminAiPage() {
  return (
    <PageMain>
      <Suspense fallback={<div>AI 분석 화면을 불러오는 중...</div>}>
        <AiAnalysis />
      </Suspense>
    </PageMain>
  );
}

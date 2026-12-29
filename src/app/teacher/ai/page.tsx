import { Suspense } from "react";
import type { Metadata } from "next";
import { PageMain } from "@/components/shell/page-layout";
import { TeacherAiClient } from "./teacher-ai-client";

export const metadata: Metadata = { title: "AI 교사 도우미" };

export default function TeacherAiPage() {
  return (
    <PageMain compact className="max-lg:pb-20">
      <Suspense
        fallback={
          <div className="font-body text-body-md text-on-surface-variant">불러오는 중...</div>
        }
      >
        <TeacherAiClient />
      </Suspense>
    </PageMain>
  );
}

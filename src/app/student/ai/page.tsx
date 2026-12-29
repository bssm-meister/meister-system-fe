import type { Metadata } from "next";
import { Suspense } from "react";
import { PageMain } from "@/components/shell/page-layout";
import { StudentAiView } from "./student-ai-view";

export const metadata: Metadata = { title: "AI 인증 코치" };

export default function StudentAiPage() {
  return (
    <Suspense fallback={<PageMain>불러오는 중...</PageMain>}>
      <StudentAiView />
    </Suspense>
  );
}

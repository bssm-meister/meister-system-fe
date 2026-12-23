import type { Metadata } from "next";
import { PageMain } from "@/components/shell/page-layout";
import { AiAnalysis } from "./ai-analysis";

export const metadata: Metadata = { title: "AI 분석" };

export default function AdminAiPage() {
  return (
    <PageMain>
      <AiAnalysis />
    </PageMain>
  );
}

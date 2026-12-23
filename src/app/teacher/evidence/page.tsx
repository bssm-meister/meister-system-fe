import type { Metadata } from "next";
import { SplitPage } from "@/components/shell/page-layout";
import { EvidenceReview } from "./evidence-review";

export const metadata: Metadata = { title: "증빙 심사" };

export default function TeacherEvidencePage() {
  return (
    <SplitPage className="max-lg:pb-12">
      <EvidenceReview />
    </SplitPage>
  );
}

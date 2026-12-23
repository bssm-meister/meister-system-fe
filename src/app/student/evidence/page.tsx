import type { Metadata } from "next";
import { SplitPage } from "@/components/shell/page-layout";
import { EvidenceBrowser } from "./evidence-browser";

export const metadata: Metadata = { title: "증빙 내역" };

export default function StudentEvidencePage() {
  return (
    <SplitPage className="max-lg:pb-8">
      <EvidenceBrowser />
    </SplitPage>
  );
}

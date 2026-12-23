import type { Metadata } from "next";
import { PageMain } from "@/components/shell/page-layout";
import { ImportWorkspace } from "./import-workspace";

export const metadata: Metadata = { title: "NEIS·일괄 등록" };

export default function AdminImportPage() {
  return (
    <PageMain>
      <ImportWorkspace />
    </PageMain>
  );
}

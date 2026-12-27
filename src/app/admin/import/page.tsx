import { Suspense } from "react";
import type { Metadata } from "next";
import { PageMain } from "@/components/shell/page-layout";
import { ImportWorkspace } from "./import-workspace";

export const metadata: Metadata = { title: "NEIS·일괄 등록" };

export default function AdminImportPage() {
  return (
    <PageMain>
      <Suspense fallback={<div>NEIS·일괄 등록 화면을 불러오는 중...</div>}>
        <ImportWorkspace />
      </Suspense>
    </PageMain>
  );
}

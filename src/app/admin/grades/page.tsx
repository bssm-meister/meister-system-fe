import { Suspense } from "react";
import type { Metadata } from "next";
import { PageMain } from "@/components/shell/page-layout";
import { GradesWorkspace } from "./grades-workspace";

export const metadata: Metadata = { title: "성적" };

export default function AdminGradesPage() {
  return (
    <PageMain>
      <Suspense fallback={<div>성적 관리 화면을 불러오는 중...</div>}>
        <GradesWorkspace />
      </Suspense>
    </PageMain>
  );
}

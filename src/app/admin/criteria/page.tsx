import { Suspense } from "react";
import type { Metadata } from "next";
import { PageMain } from "@/components/shell/page-layout";
import { CriteriaPageClient } from "./criteria-page-client";

export const metadata: Metadata = { title: "인증 기준" };

export default function AdminCriteriaPage() {
  return (
    <PageMain compact>
      <Suspense fallback={<div className="p-gutter-lg text-on-surface-variant">불러오는 중...</div>}>
        <CriteriaPageClient />
      </Suspense>
    </PageMain>
  );
}

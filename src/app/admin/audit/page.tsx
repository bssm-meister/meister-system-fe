import { Suspense } from "react";
import type { Metadata } from "next";
import { PageMain } from "@/components/shell/page-layout";
import { AuditLog } from "./audit-log";

export const metadata: Metadata = { title: "감사 로그" };

export default function AdminAuditPage() {
  return (
    <PageMain compact className="lg:max-xl:p-gutter-md">
      <Suspense fallback={<div>감사 로그를 불러오는 중...</div>}>
        <AuditLog />
      </Suspense>
    </PageMain>
  );
}

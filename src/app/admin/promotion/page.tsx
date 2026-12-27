import { Suspense } from "react";
import type { Metadata } from "next";
import { PageMain } from "@/components/shell/page-layout";
import { ChangeList } from "./change-list";

export const metadata: Metadata = { title: "진급·졸업" };

export default function AdminPromotionPage() {
  return (
    <PageMain compact>
      <Suspense fallback={<div>진급·졸업 화면을 불러오는 중...</div>}>
        <ChangeList />
      </Suspense>
    </PageMain>
  );
}

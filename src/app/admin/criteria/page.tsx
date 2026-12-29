import type { Metadata } from "next";
import { PageMain } from "@/components/shell/page-layout";
import { CriteriaTabs } from "./criteria-tabs";

export const metadata: Metadata = { title: "인증 기준" };

export default function AdminCriteriaPage() {
  return (
    <PageMain compact>
      <CriteriaTabs />
    </PageMain>
  );
}

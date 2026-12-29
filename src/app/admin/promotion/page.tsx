import type { Metadata } from "next";
import { PageMain } from "@/components/shell/page-layout";
import { ChangeList } from "./change-list";

export const metadata: Metadata = { title: "진급·졸업" };

export default function AdminPromotionPage() {
  return (
    <PageMain compact>
      <ChangeList />
    </PageMain>
  );
}

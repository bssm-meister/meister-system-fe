import type { Metadata } from "next";
import { PageMain } from "@/components/shell/page-layout";
import { UserDirectory } from "./user-directory";

export const metadata: Metadata = { title: "사용자·명단" };

export default function AdminUsersPage() {
  return (
    <PageMain compact>
      <UserDirectory />
    </PageMain>
  );
}

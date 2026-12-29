import type { Metadata } from "next";
import { PageMain } from "@/components/shell/page-layout";
import { StudentsPageClient } from "./students-page-client";

export const metadata: Metadata = { title: "담당 학생" };

export default function TeacherStudentsPage() {
  return (
    <PageMain>
      <StudentsPageClient />
    </PageMain>
  );
}

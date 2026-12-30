import type { Metadata } from "next";
import { PageMain } from "@/components/shell/page-layout";
import { GradesWorkspace } from "@/app/admin/grades/grades-workspace";

export const metadata: Metadata = { title: "성적·실적 등록" };

export default function TeacherGradesPage() {
  return (
    <PageMain>
      <GradesWorkspace />
    </PageMain>
  );
}

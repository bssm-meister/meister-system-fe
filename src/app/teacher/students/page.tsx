import type { Metadata } from "next";
import { PageMain, PageTitle } from "@/components/shell/page-layout";
import { StudentRoster } from "./student-roster";

export const metadata: Metadata = { title: "담당 학생" };

export default function TeacherStudentsPage() {
  return (
    <PageMain>
      <PageTitle>담당 학생</PageTitle>
      <StudentRoster />
    </PageMain>
  );
}

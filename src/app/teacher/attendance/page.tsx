import type { Metadata } from "next";
import { PageMain } from "@/components/shell/page-layout";
import { AttendanceWorkspace } from "@/app/admin/attendance/attendance-workspace";

export const metadata: Metadata = { title: "출결 관리" };

export default function TeacherAttendancePage() {
  return (
    <PageMain>
      <AttendanceWorkspace />
    </PageMain>
  );
}

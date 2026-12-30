import { Suspense } from "react";
import type { Metadata } from "next";
import { PageMain } from "@/components/shell/page-layout";
import { AttendanceWorkspace } from "./attendance-workspace";

export const metadata: Metadata = { title: "출결 등록" };

export default function AdminAttendancePage() {
  return (
    <PageMain>
      <Suspense fallback={<div>출결 등록 화면을 불러오는 중...</div>}>
        <AttendanceWorkspace />
      </Suspense>
    </PageMain>
  );
}

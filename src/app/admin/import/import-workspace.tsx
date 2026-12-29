"use client";

import { useState } from "react";
import { PageTitle } from "@/components/shell/page-layout";
import { AttendanceListSection } from "./attendance-list-section";
import { ExcelSections } from "./excel-sections";

export function ImportWorkspace() {
  const [attendanceVersion, setAttendanceVersion] = useState(0);

  return (
    <>
      <PageTitle>일괄 등록</PageTitle>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-md items-start">
        <ExcelSections onAttendanceImported={() => setAttendanceVersion((prev) => prev + 1)} />
      </div>
      <AttendanceListSection version={attendanceVersion} />
    </>
  );
}

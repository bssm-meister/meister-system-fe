"use client";

import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageTitle } from "@/components/shell/page-layout";
import { AttendanceListSection } from "./attendance-list-section";
import { ExcelSections } from "./excel-sections";

export function ImportWorkspace() {
  return (
    <>
      <div className="flex flex-col gap-gutter-sm">
        <Breadcrumb items={["관리자", "일괄 등록"]} />
        <PageTitle>일괄 등록</PageTitle>
      </div>
      <div className="grid lg:grid-cols-3 gap-gutter-md items-start">
        <ExcelSections />
      </div>
      <AttendanceListSection />
    </>
  );
}

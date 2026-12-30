"use client";

import { PageTitle } from "@/components/shell/page-layout";
import { ExcelSections } from "./excel-sections";

export function ImportWorkspace() {
  return (
    <>
      <PageTitle>일괄 등록</PageTitle>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-md items-start">
        <ExcelSections />
      </div>
    </>
  );
}

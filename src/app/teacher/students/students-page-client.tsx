"use client";

import { useState } from "react";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageTitle } from "@/components/shell/page-layout";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { StudentRoster } from "./student-roster";

export function StudentsPageClient() {
  const [viewMode, setViewMode] = useState<"annual" | "cumulative">("annual");

  return (
    <>
      <div className="flex flex-col gap-gutter-sm">
        <Breadcrumb items={["교사", "담당 학생"]} />
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-md max-lg:w-full">
            <PageTitle mobileTitle="담당 학생 관리" mobileCaption="학년도별 학생 인증 현황 및 상세 조회">
              담당 학생
            </PageTitle>
            <SegmentedTabs
              label="집계 기준"
              size="lg"
              mobile="fill"
              items={[{ label: "당해 학년도" }, { label: "3년 누적" }]}
              onChange={(index) => setViewMode(index === 1 ? "cumulative" : "annual")}
            />
          </div>
          <span className="font-label text-label-md text-on-surface-variant max-lg:hidden">
            {viewMode === "cumulative"
              ? "3년 누적 인증 현황 (우측 상세 패널에서 누적 API 조회)"
              : "학년도별 학생 인증 현황 및 상세 조회"}
          </span>
        </div>
      </div>
      <StudentRoster viewMode={viewMode} />
    </>
  );
}

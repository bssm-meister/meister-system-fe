import type { Metadata } from "next";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageMain, PageTitle } from "@/components/shell/page-layout";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { StudentRoster } from "./student-roster";

export const metadata: Metadata = { title: "담당 학생" };

export default function TeacherStudentsPage() {
  return (
    <PageMain>
      <div className="flex flex-col gap-gutter-sm">
        <Breadcrumb items={["교사", "담당 학생"]} />
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-md max-lg:w-full">
            <PageTitle mobileTitle="담당 학생 관리" mobileCaption="2학년 1반 · 재학생 28명">
              담당 학생
            </PageTitle>
            <SegmentedTabs
              label="집계 기준"
              size="lg"
              mobile="fill"
              items={[{ label: "당해 학년도" }, { label: "3년 누적" }]}
            />
          </div>
          <span className="font-label text-label-md text-on-surface-variant tabular-nums max-lg:hidden">
            2학년 1반 · 재학생 28명
          </span>
        </div>
      </div>
      <StudentRoster />
    </PageMain>
  );
}

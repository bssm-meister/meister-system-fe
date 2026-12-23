import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { VolunteerTable } from "./volunteer-table";

export const metadata: Metadata = { title: "봉사시간" };

export default function TeacherVolunteerPage() {
  return (
    <main className="flex-1 min-w-0 p-gutter-lg flex flex-col gap-gutter-lg">
      <div className="flex flex-col gap-gutter-sm">
        <nav
          aria-label="경로"
          className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant"
        >
          <span>교사</span>
          <span aria-hidden="true">›</span>
          <span className="text-on-surface">봉사시간</span>
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-md">
            <h1 className="font-headline text-headline-lg text-on-surface">봉사시간</h1>
            <SegmentedTabs
              label="봉사시간 관리 보기"
              size="lg"
              items={[
                { label: "학생별 누적" },
                { label: "신청 심사", count: "7" },
                { label: "직접 부여·징계 봉사" },
              ]}
            />
          </div>
          <Button variant="primary" size="md" dialog="volunteer-grant" className="gap-gutter-xs">
            <Icon name="group_add" className="text-[18px]" />
            봉사시간 일괄 부여
          </Button>
        </div>
      </div>
      <VolunteerTable />
    </main>
  );
}

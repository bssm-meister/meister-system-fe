import type { Metadata } from "next";
import { Suspense } from "react";
import { VolunteerHours } from "@/app/teacher/volunteer/volunteer-hours";
import { PageMain } from "@/components/shell/page-layout";

export const metadata: Metadata = { title: "봉사시간 관리" };

export default function AdminVolunteerPage() {
  return (
    <PageMain>
      <Suspense
        fallback={
          <div className="p-gutter-lg font-body text-body-md text-on-surface-variant">
            불러오는 중...
          </div>
        }
      >
        <VolunteerHours />
      </Suspense>
    </PageMain>
  );
}

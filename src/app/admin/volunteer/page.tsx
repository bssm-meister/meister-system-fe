import type { Metadata } from "next";
import { Suspense } from "react";
import { PageMain } from "@/components/shell/page-layout";
import { VolunteerHours } from "@/app/teacher/volunteer/volunteer-hours";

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
        <VolunteerHours breadcrumbRoot="관리자" />
      </Suspense>
    </PageMain>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { PageMain } from "@/components/shell/page-layout";
import { VolunteerHours } from "./volunteer-hours";

export const metadata: Metadata = { title: "봉사시간" };

export default function TeacherVolunteerPage() {
  return (
    <PageMain>
      <Suspense fallback={<div className="p-gutter-lg font-body text-body-md text-on-surface-variant">불러오는 중...</div>}>
        <VolunteerHours />
      </Suspense>
    </PageMain>
  );
}

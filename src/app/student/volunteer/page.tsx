import type { Metadata } from "next";
import { Suspense } from "react";
import { StudentVolunteerView } from "./student-volunteer-view";

export const metadata: Metadata = { title: "봉사시간" };

export default function StudentVolunteerPage() {
  return (
    <Suspense fallback={<div className="p-gutter-lg font-body text-body-md text-on-surface-variant">불러오는 중...</div>}>
      <StudentVolunteerView />
    </Suspense>
  );
}

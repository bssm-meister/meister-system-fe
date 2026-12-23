import type { Metadata } from "next";
import { PageMain } from "@/components/shell/page-layout";
import { VolunteerHours } from "./volunteer-hours";

export const metadata: Metadata = { title: "봉사시간" };

export default function TeacherVolunteerPage() {
  return (
    <PageMain>
      <VolunteerHours />
    </PageMain>
  );
}

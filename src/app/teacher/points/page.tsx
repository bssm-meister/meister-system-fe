import type { Metadata } from "next";
import { PointsWorkspace } from "./points-workspace";

export const metadata: Metadata = { title: "상벌점 관리" };

export default function TeacherPointsPage() {
  return <PointsWorkspace />;
}

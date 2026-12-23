import type { Metadata } from "next";
import { MyPage } from "@/components/account/my-page";

export const metadata: Metadata = { title: "마이페이지" };

export default function TeacherMyPage() {
  return <MyPage role="teacher" />;
}

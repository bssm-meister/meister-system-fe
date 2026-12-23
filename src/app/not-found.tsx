import type { Metadata } from "next";
import { ErrorScreen } from "@/components/error/error-screen";
import { HomeLink } from "@/components/error/home-link";

export const metadata: Metadata = { title: "페이지를 찾을 수 없습니다" };

export default function NotFound() {
  return (
    <ErrorScreen
      tone="missing"
      status="404 · 경로 없음"
      title="페이지를 찾을 수 없습니다"
      description="주소가 바뀌었거나 삭제된 페이지일 수 있습니다."
    >
      <HomeLink />
    </ErrorScreen>
  );
}

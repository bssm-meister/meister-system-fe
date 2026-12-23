import type { Metadata } from "next";
import Link from "next/link";
import { ErrorScreen } from "@/components/error/error-screen";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "접근 권한 없음" };

export default function ForbiddenPage() {
  return (
    <ErrorScreen
      tone="denied"
      status="403 · 접근 제한"
      title="이 메뉴를 볼 권한이 없습니다"
      description="현재 로그인한 학생 계정으로는 접근할 수 없는 페이지입니다."
    >
      <Link href="/student" className={buttonClass({ size: "cta", className: "px-gutter-xl" })}>
        대시보드로 돌아가기
      </Link>
    </ErrorScreen>
  );
}

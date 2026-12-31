"use client";

import { useEffect } from "react";
import { ErrorScreen } from "@/components/error/error-screen";
import { HomeLink } from "@/components/error/home-link";
import { InquiryButton } from "@/components/error/inquiry-button";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorScreen
      tone="failed"
      status="화면 오류"
      title="화면을 표시하지 못했습니다"
      description="잠시 후 다시 시도해 주세요. 계속 같은 화면이 보이면 학교 관리자에게 알려 주세요."
    >
      <div className="flex flex-wrap justify-center gap-gutter-sm">
        <Button size="cta" variant="secondary" onClick={() => retry()}>
          다시 시도
        </Button>
        <InquiryButton />
        <HomeLink />
      </div>
    </ErrorScreen>
  );
}

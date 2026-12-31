"use client";

import { DialogProvider } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/api/auth-store";

/** 오류 화면은 메뉴 바깥에 그려지므로 문의 창을 여는 버튼을 따로 둔다. */
export function InquiryButton() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    // 가운데로 맞춘 오류 화면의 정렬이 문의 창에 이어지지 않게 한다.
    <div className="contents text-left">
      <DialogProvider>
        <Button size="cta" variant="secondary" dialog="bug-report">
          문의하기
        </Button>
      </DialogProvider>
    </div>
  );
}

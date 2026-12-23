"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthActions } from "@/components/auth/auth-actions";
import { TextField } from "@/components/auth/text-field";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Badge } from "@/components/ui/badge";
import { SegmentedControl } from "@/components/ui/segmented-control";

const codeTypes = ["초대 코드", "관리자 코드"] as const;

export function SignupForm() {
  const router = useRouter();
  const { open } = useDialog();
  const [codeType, setCodeType] = useState<(typeof codeTypes)[number]>("초대 코드");
  const invited = codeType === "초대 코드";

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        open("email-otp", { onSubmit: () => router.push("/signup/account") });
      }}
      className="flex flex-col gap-gutter-md"
    >
      <div className="flex flex-col gap-gutter-xs">
        <span aria-hidden="true" className="font-label text-label-md text-on-surface max-md:hidden">
          코드 종류
        </span>
        <SegmentedControl
          label="코드 종류"
          size="lg"
          items={codeTypes.map((label) => ({ label }))}
          onChange={(index) => setCodeType(codeTypes[index])}
        />
      </div>
      {/* 코드 종류를 바꾸면 입력값도 새로 시작한다 */}
      <div key={codeType} className="contents">
        <TextField
          id="signup-code"
          name="code"
          label={codeType}
          defaultValue={invited ? "INV-2026-BSSM-A1B2" : undefined}
          placeholder={invited ? "초대 코드를 입력하세요" : "관리자 가입 코드를 입력하세요"}
          mono={invited}
          required
          helper={
            invited ? (
              <span className="flex flex-wrap items-center gap-gutter-sm pt-gutter-xs">
                <Badge tone="success">학생 초대 코드</Badge>
                <span className="font-label text-label-md tabular-nums">
                  2026.12.16까지 · 1회용
                </span>
              </span>
            ) : undefined
          }
        />
        <TextField
          id="signup-name"
          name="name"
          label="이름"
          autoComplete="name"
          defaultValue={invited ? "김민준" : undefined}
          placeholder="이름을 입력하세요"
          required
        />
        <TextField
          id="signup-email"
          name="email"
          type="email"
          label="이메일"
          autoComplete="email"
          defaultValue={invited ? "26_1307@bssm.hs.kr" : undefined}
          placeholder="학교 이메일(@bssm.hs.kr)을 입력하세요"
          required
          helper="이 주소로 6자리 인증번호를 보냅니다"
        />
      </div>
      <AuthActions
        back={{ label: "로그인으로", icon: "arrow_back", href: "/login" }}
        submit={{ label: "인증번호 받기", icon: "mail" }}
      />
    </form>
  );
}

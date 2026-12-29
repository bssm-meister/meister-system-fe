"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthActions } from "@/components/auth/auth-actions";
import { TextField } from "@/components/auth/text-field";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { ApiError, authApi, useAuth } from "@/lib/api";
import type { SendOtpInput } from "@/lib/api/endpoints/auth";
import { resolveAuthenticatedDestination } from "@/lib/login-redirect";
import { maskEmailAddress, writeSignupFlow, type SignupFlowState } from "../auth-flow-storage";

const ROSTER_ROLES: ReadonlyArray<{ id: "student" | "teacher"; label: string }> = [
  { id: "student", label: "학생" },
  { id: "teacher", label: "교사" },
];

const STUDENT_NUMBER_PATTERN = /^[1-3][0-9]{3}$/;
const INVITATION_CODE_PREFIX = /^INV-/i;

export function SignupForm() {
  const router = useRouter();
  const { open } = useDialog();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading || !user) return;
    router.replace(resolveAuthenticatedDestination(user));
  }, [isLoading, user, router]);

  const [codeMode, setCodeMode] = useState(false);
  const [rosterRole, setRosterRole] = useState<"student" | "teacher">("student");
  const [studentNumber, setStudentNumber] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function handleRosterRoleChange(index: number) {
    const nextRole = ROSTER_ROLES[index]?.id ?? "student";
    setRosterRole(nextRole);
    setErrorMessage(null);
    if (nextRole === "teacher") {
      setStudentNumber("");
    }
  }

  function enterCodeMode() {
    setCodeMode(true);
    setStudentNumber("");
    setErrorMessage(null);
  }

  function exitCodeMode() {
    setCodeMode(false);
    setCodeInput("");
    setErrorMessage(null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending) return;

    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedStudentNo = studentNumber.trim();
    const trimmedCode = codeInput.trim();

    if (codeMode) {
      if (!trimmedCode) {
        setErrorMessage("초대 코드 또는 관리자 코드를 입력해 주세요.");
        return;
      }
    } else if (rosterRole === "student" && !STUDENT_NUMBER_PATTERN.test(trimmedStudentNo)) {
      setErrorMessage("학번은 1~3학년 4자리 숫자(예: 2107)로 입력해 주세요.");
      return;
    }

    if (!trimmedName) {
      setErrorMessage("이름을 입력해 주세요.");
      return;
    }
    if (!trimmedEmail) {
      setErrorMessage("이메일을 입력해 주세요.");
      return;
    }

    // 선택된 가입 방식의 필드만 전송한다.
    let sendPayload: SendOtpInput;
    let baseFlow: Omit<SignupFlowState, "register_token" | "verified">;

    if (codeMode) {
      if (INVITATION_CODE_PREFIX.test(trimmedCode)) {
        sendPayload = {
          email: trimmedEmail,
          purpose: "register",
          invitation_code: trimmedCode,
          name: trimmedName,
        };
        baseFlow = {
          mode: "invitation",
          invitation_code: trimmedCode,
          name: trimmedName,
          email: trimmedEmail,
        };
      } else {
        sendPayload = {
          email: trimmedEmail,
          purpose: "register",
          admin_registration_code: trimmedCode,
          name: trimmedName,
        };
        baseFlow = {
          mode: "admin",
          admin_registration_code: trimmedCode,
          name: trimmedName,
          email: trimmedEmail,
        };
      }
    } else if (rosterRole === "student") {
      sendPayload = {
        email: trimmedEmail,
        purpose: "register",
        roster_role: "student",
        student_number: trimmedStudentNo,
        name: trimmedName,
      };
      baseFlow = {
        mode: "roster",
        roster_role: "student",
        student_number: trimmedStudentNo,
        name: trimmedName,
        email: trimmedEmail,
      };
    } else {
      sendPayload = {
        email: trimmedEmail,
        purpose: "register",
        roster_role: "teacher",
        name: trimmedName,
      };
      baseFlow = {
        mode: "roster",
        roster_role: "teacher",
        name: trimmedName,
        email: trimmedEmail,
      };
    }

    setIsSending(true);
    setErrorMessage(null);

    try {
      const res = (await authApi.sendOtp(sendPayload)) as {
        cooldown_seconds?: number;
        masked_email?: string;
      } | null;

      writeSignupFlow({
        ...baseFlow,
        verified: false,
      });

      open("email-otp", {
        data: {
          ...sendPayload,
          masked_email: res?.masked_email ?? maskEmailAddress(trimmedEmail),
          cooldown_seconds: res?.cooldown_seconds ?? 60,
        },
        onSubmit: async (form) => {
          const code = String(form.get("code") ?? "").trim();
          if (code.length !== 6) {
            throw new Error("6자리 인증번호를 모두 입력해 주세요.");
          }
          const verifyRes = await authApi.verifyOtp({
            email: trimmedEmail,
            code,
            purpose: "register",
          });
          // BE는 모든 purpose에 대해 reset_token 필드로 1회성 토큰을 반환한다.
          const registerToken = verifyRes.reset_token ?? verifyRes.register_token;
          if (!registerToken) {
            throw new Error("이메일 인증을 마치지 못했습니다. 인증번호를 다시 받아 주세요.");
          }
          writeSignupFlow({
            ...baseFlow,
            register_token: registerToken,
            verified: true,
          });
          router.push("/signup/account");
        },
      });
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else if (err instanceof Error && err.message.trim()) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("인증번호 발송에 실패했습니다. 잠시 후 다시 시도해 주세요.");
      }
    } finally {
      setIsSending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" aria-busy={isSending}>
      {codeMode ? (
        <TextField
          key="access-code"
          id="signup-access-code"
          name="code"
          label="초대 코드 또는 관리자 코드"
          value={codeInput}
          onChange={(e) => {
            setCodeInput(e.target.value);
            if (errorMessage) setErrorMessage(null);
          }}
          placeholder="학교에서 받은 코드"
          mono
          required
          helper="학교에서 받은 코드를 그대로 입력하세요."
        />
      ) : (
        <>
          <div className="flex flex-col gap-gutter-xs">
            <span
              aria-hidden="true"
              className="font-label text-label-md text-on-surface max-md:hidden"
            >
              대상 구분
            </span>
            <SegmentedControl
              label="대상 구분"
              size="lg"
              items={ROSTER_ROLES.map(({ label }) => ({ label }))}
              defaultIndex={rosterRole === "student" ? 0 : 1}
              onChange={handleRosterRoleChange}
            />
          </div>
          {rosterRole === "student" ? (
            <TextField
              key="student-number"
              id="signup-student-number"
              name="student_number"
              label="학번"
              inputMode="numeric"
              maxLength={4}
              value={studentNumber}
              onChange={(e) => {
                setStudentNumber(e.target.value.replace(/\D/g, "").slice(0, 4));
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="예: 2107"
              mono
              required
              helper="학년·반·번호 4자리 (2학년 1반 7번 → 2107)"
            />
          ) : null}
        </>
      )}

      <TextField
        id="signup-name"
        name="name"
        label="이름"
        autoComplete="name"
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          if (errorMessage) setErrorMessage(null);
        }}
        placeholder="실명을 입력하세요"
        maxLength={20}
        required
      />
      <TextField
        id="signup-email"
        name="email"
        type="email"
        label="이메일"
        autoComplete="email"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          if (errorMessage) setErrorMessage(null);
        }}
        placeholder="학교 이메일(@bssm.hs.kr)을 입력하세요"
        required
        helper={
          !codeMode && rosterRole === "teacher"
            ? "학교에 등록된 교사 이메일이어야 합니다. 이 주소로 6자리 인증번호를 보냅니다."
            : "이 주소로 6자리 인증번호를 보냅니다."
        }
      />

      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
        >
          <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
          <span className="min-w-0 break-words">{errorMessage}</span>
        </div>
      ) : null}

      <div className="flex justify-center md:justify-end">
        {codeMode ? (
          <Button
            type="button"
            variant="text"
            size="sm"
            onClick={exitCodeMode}
            className="gap-gutter-xs max-md:rounded-full"
          >
            <Icon name="badge" className="text-[16px]" />
            코드 없이 가입하기
          </Button>
        ) : (
          <Button
            type="button"
            variant="text"
            size="sm"
            onClick={enterCodeMode}
            className="gap-gutter-xs max-md:rounded-full"
          >
            <Icon name="key" className="text-[16px]" />
            초대·관리자 코드로 가입하기
          </Button>
        )}
      </div>

      <AuthActions
        back={{ label: "로그인으로", icon: "arrow_back", href: "/login" }}
        submit={{
          label: isSending ? "발송 중..." : "인증번호 받기",
          icon: "mail",
          disabled: isSending,
        }}
      />
    </form>
  );
}

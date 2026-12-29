"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { AuthActions } from "@/components/auth/auth-actions";
import { Note } from "@/components/auth/note";
import { TextField } from "@/components/auth/text-field";
import { DialogButton } from "@/components/dialogs/dialog-button";
import { LEGAL_DOCUMENTS } from "@/components/legal/legal-documents";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ApiError, authApi } from "@/lib/api";
import type { RegisterInput } from "@/lib/api/endpoints/auth";
import { loginPath } from "@/lib/login-redirect";
import { readSignupFlow, writeSignupFlow, type SignupFlowState } from "../../auth-flow-storage";

const consents = [
  { id: "terms", label: "[필수] 이용약관 동의" },
  { id: "privacy", label: "[필수] 개인정보 수집·이용 동의" },
] as const;

const checkbox =
  "w-5 h-5 md:w-4 md:h-4 rounded-xs border-outline text-primary focus:ring-primary shrink-0";

let cachedFlowRaw: string | null | undefined;
let cachedFlow: SignupFlowState | null = null;

function subscribeNoop() {
  return () => {};
}

function getSignupFlowSnapshot(): SignupFlowState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem("meister_signup_flow");
    if (raw !== cachedFlowRaw) {
      cachedFlowRaw = raw;
      cachedFlow = readSignupFlow();
    }
    return cachedFlow;
  } catch {
    return null;
  }
}

function formatModeLabel(flow: SignupFlowState): string {
  if (flow.mode === "roster") {
    if (flow.roster_role === "student" && flow.student_number) {
      return `학생 (${flow.student_number})`;
    }
    return "교사";
  }
  if (flow.mode === "admin") return "관리자 코드로 가입";
  return "초대 코드로 가입";
}

export function AccountForm() {
  const router = useRouter();
  const flow = useSyncExternalStore(subscribeNoop, getSignupFlowSnapshot, () => null);
  const [agreed, setAgreed] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isRegistered = useRef(false);
  const allAgreed = agreed.length === consents.length;

  // 가입 정보를 바로 지우면 로그인 화면으로 넘어가기 전에 "인증 정보가 없다"는 안내가 잠깐 보인다.
  // 화면을 떠날 때 지운다.
  useLayoutEffect(
    () => () => {
      if (!isRegistered.current) return;
      isRegistered.current = false;
      writeSignupFlow(null);
      setAgreed([]);
      setIsSubmitting(false);
    },
    [],
  );

  if (!flow || !flow.verified || !flow.register_token) {
    return (
      <div className="flex flex-col gap-gutter-md">
        <Note tone="warning">
          이메일 인증 정보가 없거나 만료되었습니다. 이전 단계에서 다시 인증해 주세요.
        </Note>
        <Link
          href="/signup"
          className={buttonClass({
            variant: "primary",
            size: "lg",
            className: "w-full max-md:rounded-full",
          })}
        >
          인증 단계로 돌아가기
        </Link>
      </div>
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting || !allAgreed || !flow?.register_token) return;

    const formData = new FormData(event.currentTarget);
    const id = String(formData.get("username") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const passwordConfirm = String(formData.get("passwordConfirm") ?? "");

    if (id && (id.length < 3 || !/^[A-Za-z0-9_.-]+$/.test(id))) {
      setErrorMessage("아이디는 영문, 숫자, _, ., - 만 사용하여 3자 이상 입력해 주세요.");
      return;
    }
    if (password !== passwordConfirm) {
      setErrorMessage("비밀번호 확인이 일치하지 않습니다.");
      return;
    }

    // 선택된 가입 방식의 필드만 정확히 포함한다. (id는 입력된 경우에만 전송)
    let payload: RegisterInput;
    const common = {
      ...(id ? { id } : {}),
      password,
      name: flow.name,
      email: flow.email,
      register_token: flow.register_token,
      terms_agreed: true as const,
      terms_version: LEGAL_DOCUMENTS.terms.consentVersion,
      privacy_agreed: true as const,
      privacy_version: LEGAL_DOCUMENTS.privacy.consentVersion,
    };

    if (flow.mode === "roster") {
      if (flow.roster_role === "student") {
        payload = {
          ...common,
          roster_role: "student",
          student_number: flow.student_number,
        };
      } else {
        payload = {
          ...common,
          roster_role: "teacher",
        };
      }
    } else if (flow.mode === "invitation") {
      payload = {
        ...common,
        invitation_code: flow.invitation_code,
      };
    } else {
      payload = {
        ...common,
        admin_registration_code: flow.admin_registration_code,
      };
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      await authApi.register(payload);
      isRegistered.current = true;
      router.replace(loginPath({ notice: "registered" }));
    } catch (err: unknown) {
      setIsSubmitting(false);
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else if (err instanceof Error && err.message.trim()) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("회원가입 처리 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.");
      }
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" aria-busy={isSubmitting}>
      <div className="bg-surface-container-low rounded-md px-gutter-md py-gutter-sm md:py-gutter-md flex items-center justify-between gap-gutter-sm max-md:border max-md:border-outline-variant/60">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <div
            aria-hidden="true"
            className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-label-lg shrink-0 max-md:hidden"
          >
            {flow.name.slice(0, 1) || "회"}
          </div>
          <div className="min-w-0">
            <p className="font-title text-label-lg md:text-title-md text-on-surface truncate tabular-nums">
              {flow.name} · {formatModeLabel(flow)}
            </p>
            <p className="font-body text-body-sm text-on-surface-variant truncate max-md:hidden">
              {flow.email}
            </p>
          </div>
        </div>
        <Badge tone="success" className="shrink-0">
          이메일 인증됨
        </Badge>
      </div>
      <TextField
        id="account-password"
        name="password"
        type="password"
        label="비밀번호"
        autoComplete="new-password"
        placeholder="비밀번호를 입력하세요"
        minLength={8}
        maxLength={72}
        required
        revealable
        helper="영문 대소문자·숫자·특수문자를 섞어 8자 이상"
        onChange={() => {
          if (errorMessage) setErrorMessage(null);
        }}
      />
      <TextField
        id="account-password-confirm"
        name="passwordConfirm"
        type="password"
        label="비밀번호 확인"
        autoComplete="new-password"
        placeholder="비밀번호를 한 번 더 입력하세요"
        minLength={8}
        maxLength={72}
        required
        revealable
        onChange={() => {
          if (errorMessage) setErrorMessage(null);
        }}
      />
      <details className="group rounded-md bg-surface-container-low/70 border border-outline-variant/40 px-gutter-md py-gutter-sm">
        <summary className="flex items-center justify-between gap-gutter-sm cursor-pointer list-none font-label text-label-md text-on-surface-variant hover:text-on-surface [&::-webkit-details-marker]:hidden">
          <span>아이디 직접 입력 (선택 · 미입력 시 이메일로 자동 생성)</span>
          <Icon
            name="expand_more"
            className="text-[18px] transition-transform group-open:rotate-180 shrink-0"
          />
        </summary>
        <div className="pt-gutter-sm">
          <TextField
            id="account-id"
            name="username"
            label="아이디 (선택)"
            autoComplete="username"
            placeholder="미입력 시 이메일 주소 앞부분으로 자동 생성"
            maxLength={50}
            helper="영문, 숫자, 밑줄(_), 점(.), 하이픈(-) 3~50자"
            onChange={() => {
              if (errorMessage) setErrorMessage(null);
            }}
          />
        </div>
      </details>
      <fieldset className="bg-surface-container-low rounded-md p-gutter-md flex flex-col gap-gutter-sm">
        <legend className="sr-only">약관 동의</legend>
        <label className="flex items-center gap-gutter-sm cursor-pointer">
          <input
            type="checkbox"
            checked={allAgreed}
            onChange={() => setAgreed(allAgreed ? [] : consents.map(({ id }) => id))}
            className={checkbox}
          />
          <span className="font-title text-label-lg md:text-title-md text-on-surface">
            전체 동의
          </span>
        </label>
        <div className="border-t border-outline-variant/50" />
        {consents.map(({ id, label }) => (
          <div key={id} className="flex items-start md:items-center justify-between gap-gutter-sm">
            <label className="flex items-start gap-gutter-sm cursor-pointer min-w-0">
              <input
                type="checkbox"
                name={id}
                checked={agreed.includes(id)}
                onChange={() =>
                  setAgreed((current) =>
                    current.includes(id)
                      ? current.filter((value) => value !== id)
                      : [...current, id],
                  )
                }
                className={`mt-0.5 ${checkbox}`}
              />
              <span className="flex flex-col min-w-0">
                <span className="font-body text-body-md text-on-surface">{label}</span>
                <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                  시행일 {LEGAL_DOCUMENTS[id].effectiveDate}
                </span>
              </span>
            </label>
            <DialogButton
              dialog="terms-view"
              dialogData={{ type: id }}
              aria-label={`${label} 내용 보기`}
              className="min-h-10 px-gutter-xs font-label text-label-md text-primary hover:underline shrink-0 whitespace-nowrap rounded-xs focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
            >
              보기 ›
            </DialogButton>
          </div>
        ))}
      </fieldset>
      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
        >
          <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
          <span className="min-w-0 break-words">{errorMessage}</span>
        </div>
      ) : null}
      <div className="flex flex-col gap-gutter-xs">
        <AuthActions
          back={{ label: "이전", href: "/signup" }}
          submit={{
            label: isSubmitting ? "가입 중..." : "가입 완료",
            icon: "check",
            disabled: !allAgreed || isSubmitting,
            describedBy: allAgreed ? undefined : "consent-hint",
          }}
        />
        {allAgreed ? null : (
          <p
            id="consent-hint"
            className="font-body text-body-sm text-on-surface-variant text-center md:text-right"
          >
            필수 항목에 모두 동의해야 가입할 수 있습니다.
          </p>
        )}
      </div>
    </form>
  );
}

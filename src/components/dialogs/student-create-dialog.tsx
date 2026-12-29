"use client";

import { useEffect, useRef, useState } from "react";
import { DialogFooter } from "@/components/dialogs/dialog-frame";
import { PasswordComplexityHint } from "@/components/dialogs/password-complexity-hint";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { adminApi, ApiError, useAcademicYear } from "@/lib/api";
import { cn } from "@/lib/cn";

type StudentCreateDialogProps = {
  onClose?: () => void;
  onCreated?: () => void;
};

const inputClass =
  "w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20";

type IssuedSingleCredential = {
  name: string;
  email: string;
  id?: string;
  initial_password: string;
};

export default function StudentCreateDialog({ onClose, onCreated }: StudentCreateDialogProps = {}) {
  const dialog = useDialog();
  const { year: activeYear } = useAcademicYear();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const handleClose = onClose ?? dialog.close;

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (!el.open) el.showModal();
    return () => el.close();
  }, []);

  const [name, setName] = useState("");
  const [studentUid, setStudentUid] = useState("");
  const [targetYear, setTargetYear] = useState(String(activeYear));
  const [grade, setGrade] = useState("1");
  const [classNo, setClassNo] = useState("1");
  const [number, setNumber] = useState("1");
  const [email, setEmail] = useState("");
  const [loginId, setLoginId] = useState("");
  const [initialPassword, setInitialPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [issued, setIssued] = useState<IssuedSingleCredential | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const trimmedName = name.trim();
    const trimmedUid = studentUid.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedId = loginId.trim();
    const parsedYear = Number(targetYear);
    const parsedGrade = Number(grade);
    const parsedClass = Number(classNo);
    const parsedNumber = Number(number);

    if (!trimmedName) {
      setErrorMessage("이름을 입력해 주세요.");
      return;
    }
    if (!trimmedUid) {
      setErrorMessage("학생 고유번호를 입력해 주세요.");
      return;
    }
    if (!Number.isInteger(parsedYear) || parsedYear < 2000 || parsedYear > 9999) {
      setErrorMessage("대상 학년도를 올바르게 입력해 주세요.");
      return;
    }
    if (!Number.isInteger(parsedGrade) || parsedGrade < 1 || parsedGrade > 3) {
      setErrorMessage("학년은 1~3 사이로 입력해 주세요.");
      return;
    }
    if (!Number.isInteger(parsedClass) || parsedClass < 1 || parsedClass > 99) {
      setErrorMessage("반은 1 이상의 정수로 입력해 주세요.");
      return;
    }
    if (!Number.isInteger(parsedNumber) || parsedNumber < 1 || parsedNumber > 99) {
      setErrorMessage("번호는 1 이상의 정수로 입력해 주세요.");
      return;
    }
    if (initialPassword && initialPassword.length < 8) {
      setErrorMessage("초기 비밀번호는 8자 이상으로 입력해 주세요.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const created = (await adminApi.createStudent({
        name: trimmedName,
        student_uid: trimmedUid,
        grade: parsedGrade,
        class_no: parsedClass,
        number: parsedNumber,
        target_year: parsedYear,
        ...(trimmedEmail ? { email: trimmedEmail } : {}),
        ...(trimmedId ? { id: trimmedId } : {}),
        ...(initialPassword ? { initial_password: initialPassword } : {}),
      })) as unknown as {
        name?: string;
        email?: string | null;
        id?: string;
        initial_password?: string | null;
      };
      onCreated?.();
      if (created?.initial_password) {
        setIssued({
          name: created.name ?? trimmedName,
          email: created.email ?? (trimmedEmail || "-"),
          id: created.id ?? (trimmedId || undefined),
          initial_password: created.initial_password,
        });
        return;
      }
      handleClose();
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : "학생 등록에 실패했습니다. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCopyCredential() {
    if (!issued) return;
    try {
      await navigator.clipboard.writeText(
        `이메일: ${issued.email}\n초기 비밀번호: ${issued.initial_password}`,
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrorMessage("클립보드 복사에 실패했습니다. 직접 선택하여 복사해 주세요.");
    }
  }

  return (
    <dialog
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-create-title"
      aria-describedby="student-create-desc"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
      className={cn(
        "m-auto w-full max-w-[560px] max-h-[calc(100dvh-48px)] flex flex-col overflow-y-auto bg-surface-container-high text-on-surface shadow-xl",
        "rounded-[28px] animate-dialog-in backdrop:bg-black/[0.32] p-gutter-lg gap-gutter-md",
        "max-md:mb-0 max-md:max-w-none! max-md:max-h-[92dvh] max-md:rounded-t-xl max-md:rounded-b-none max-md:bg-surface-container-low max-md:animate-sheet-in max-md:px-5 max-md:pb-0",
      )}
    >
      <header className="flex items-start justify-between gap-gutter-md max-md:-mx-5 max-md:px-5 max-md:pb-3 max-md:border-b border-outline-variant/40">
        <div className="flex flex-col gap-gutter-xs min-w-0">
          <h1
            id="student-create-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            학생 개별 등록
          </h1>
          <p
            id="student-create-desc"
            className="font-body text-body-sm md:text-body-md text-on-surface-variant text-pretty"
          >
            신입생 또는 전입생 계정을 개별 등록합니다. 이름 뒤 동명이인 번호(1)는 자동으로
            정리됩니다.
          </p>
        </div>
        <button
          type="button"
          aria-label="닫기"
          onClick={handleClose}
          className="inline-flex items-center justify-center w-10 h-10 rounded-full text-on-surface-variant hover:bg-surface-container-highest transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary shrink-0"
        >
          <Icon name="close" className="text-[20px]" />
        </button>
      </header>
      {issued ? (
        <div className="flex flex-col gap-gutter-md">
          <div className="rounded-md bg-warning-container/70 text-on-warning-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
            <Icon name="warning" className="text-[18px] shrink-0 mt-0.5" />
            <p className="font-body text-body-sm text-pretty">
              이 창을 닫으면 초기 비밀번호는 다시 볼 수 없습니다. 안전한 경로로 학생에게 전달해
              주세요. (첫 로그인 시 비밀번호 변경 필수)
            </p>
          </div>
          <div className="rounded-md bg-surface-container-lowest border border-outline-variant/60 p-gutter-md flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-on-surface-variant">이름</span>
              <span className="font-title text-title-md text-on-surface">{issued.name}</span>
            </div>
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-on-surface-variant">이메일</span>
              <span className="font-mono text-body-md text-on-surface select-all">
                {issued.email}
              </span>
            </div>
            <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-outline-variant/40">
              <span className="font-label text-label-md text-on-surface-variant">
                초기 비밀번호
              </span>
              <code className="font-mono text-title-md text-primary tracking-wide select-all">
                {issued.initial_password}
              </code>
            </div>
          </div>
          {errorMessage ? (
            <p role="alert" className="font-body text-body-sm text-error">
              {errorMessage}
            </p>
          ) : null}
          <DialogFooter>
            <Button
              variant="secondary"
              size="md"
              pill
              type="button"
              onClick={() => void handleCopyCredential()}
              className="gap-gutter-xs"
            >
              <Icon name={copied ? "check" : "content_copy"} className="text-[18px]" />
              {copied ? "복사됨" : "복사"}
            </Button>
            <Button variant="primary" size="md" pill type="button" onClick={handleClose}>
              확인(닫기)
            </Button>
          </DialogFooter>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" aria-busy={isSubmitting}>
        {errorMessage ? (
          <div
            role="alert"
            className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
          >
            <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
            <span className="min-w-0 break-words">{errorMessage}</span>
          </div>
        ) : null}
        <fieldset disabled={isSubmitting} className="flex flex-col gap-gutter-md">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">이름 *</span>
              <input
                type="text"
                maxLength={20}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder="예: 김민준"
                required
                className={inputClass}
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">학생 고유번호 *</span>
              <input
                type="text"
                maxLength={50}
                value={studentUid}
                onChange={(e) => {
                  setStudentUid(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder="예: S2026-0001"
                required
                className={`${inputClass} font-mono tabular-nums`}
              />
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">대상 학년도 *</span>
              <input
                type="number"
                min={2000}
                max={9999}
                value={targetYear}
                onChange={(e) => setTargetYear(e.target.value)}
                required
                className={`${inputClass} tabular-nums`}
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">학년 *</span>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className={inputClass}
              >
                <option value="1">1학년</option>
                <option value="2">2학년</option>
                <option value="3">3학년</option>
              </select>
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">반 *</span>
              <input
                type="number"
                min={1}
                max={99}
                value={classNo}
                onChange={(e) => setClassNo(e.target.value)}
                required
                className={`${inputClass} tabular-nums`}
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">번호 *</span>
              <input
                type="number"
                min={1}
                max={99}
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                required
                className={`${inputClass} tabular-nums`}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">이메일 (권장)</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@bssm.hs.kr"
                className={inputClass}
              />
              <span className="font-body text-body-sm text-on-surface-variant">
                NEIS 사전 등록 시에만 비워 두세요.
              </span>
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">아이디 (선택)</span>
              <input
                type="text"
                maxLength={50}
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                placeholder="미입력 시 자동 생성"
                className={`${inputClass} font-mono`}
              />
            </label>
          </div>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">초기 비밀번호 (선택)</span>
            <input
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              value={initialPassword}
              onChange={(e) => setInitialPassword(e.target.value)}
              placeholder="8자 이상 입력 또는 비워 두기"
              className={inputClass}
            />
            <PasswordComplexityHint
              password={initialPassword}
              username={loginId}
              email={email}
            />
            <span className="font-body text-body-sm text-on-surface-variant">
              미입력 시 안전한 12자 초기 비밀번호가 자동 발급되며, 생성 직후 1회만 표시됩니다. 첫
              로그인 시 반드시 변경해야 합니다.
            </span>
          </label>
        </fieldset>

        <DialogFooter>
          <Button variant="text" size="compact" pill type="button" onClick={handleClose}>
            취소
          </Button>
          <Button
            variant="primary"
            size="md"
            pill
            type="submit"
            disabled={isSubmitting}
            className="gap-gutter-sm"
          >
            <Icon name="person_add" className="text-[18px]" />
            {isSubmitting ? "등록 중..." : "학생 등록"}
          </Button>
        </DialogFooter>
        </form>
      )}
    </dialog>
  );
}

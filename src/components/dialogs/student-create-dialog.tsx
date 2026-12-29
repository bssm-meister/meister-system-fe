"use client";

import { useState } from "react";
import { IssuedCredentialDialog } from "@/app/admin/users/issued-credential-dialog";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { PasswordComplexityHint } from "@/components/dialogs/password-complexity-hint";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { adminApi, ApiError, useAcademicYear } from "@/lib/api";
import type { CreatedAccountResult } from "@/lib/api/endpoints/admin";

export type StudentCreateDialogData = {
  onCreated?: () => void;
};

const inputClass =
  "w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20";

export default function StudentCreateDialog() {
  const { onCreated } = useDialogData<StudentCreateDialogData>({});
  const { close } = useDialog();
  const { year: activeYear, years } = useAcademicYear();

  const [name, setName] = useState("");
  const [studentUid, setStudentUid] = useState("");
  const [targetYear, setTargetYear] = useState(String(activeYear));
  const [grade, setGrade] = useState("");
  const [classNo, setClassNo] = useState("");
  const [number, setNumber] = useState("");
  const [email, setEmail] = useState("");
  const [loginId, setLoginId] = useState("");
  const [initialPassword, setInitialPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [issued, setIssued] = useState<CreatedAccountResult | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const trimmedName = name.trim();
    const trimmedUid = studentUid.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedId = loginId.trim();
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
    if (!Number.isInteger(parsedGrade) || parsedGrade < 1 || parsedGrade > 3) {
      setErrorMessage("학년을 선택해 주세요.");
      return;
    }
    if (!Number.isInteger(parsedClass) || parsedClass < 1 || parsedClass > 99) {
      setErrorMessage("반을 1~99 사이 숫자로 입력해 주세요.");
      return;
    }
    if (!Number.isInteger(parsedNumber) || parsedNumber < 1 || parsedNumber > 99) {
      setErrorMessage("번호를 1~99 사이 숫자로 입력해 주세요.");
      return;
    }
    if (initialPassword && initialPassword.length < 8) {
      setErrorMessage("초기 비밀번호는 8자 이상으로 입력해 주세요.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const created = await adminApi.createStudent({
        name: trimmedName,
        student_uid: trimmedUid,
        grade: parsedGrade,
        class_no: parsedClass,
        number: parsedNumber,
        target_year: Number(targetYear),
        ...(trimmedEmail ? { email: trimmedEmail } : {}),
        ...(trimmedId ? { id: trimmedId } : {}),
        ...(initialPassword ? { initial_password: initialPassword } : {}),
      });
      onCreated?.();
      if (created.initial_password) setIssued(created);
      else close();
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

  if (issued?.initial_password) {
    return (
      <IssuedCredentialDialog
        title="학생 계정을 만들었습니다"
        fields={[
          { label: "이름", value: issued.name },
          { label: "아이디", value: issued.id },
          { label: "이메일", value: issued.email },
        ]}
        passwordLabel="초기 비밀번호"
        password={issued.initial_password}
        onClose={close}
      />
    );
  }

  return (
    <DialogFrame
      labelledBy="student-create-title"
      describedBy="student-create-desc"
      busy={isSubmitting}
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="student-create-title"
        title="학생 등록"
        descriptionId="student-create-desc"
        description="신입생이나 전입생 계정을 한 명씩 만듭니다"
      />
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
              <span className="font-label text-label-md text-on-surface">학년도 *</span>
              <select
                value={targetYear}
                onChange={(e) => setTargetYear(e.target.value)}
                className={`${inputClass} tabular-nums`}
              >
                {years.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">학년 *</span>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                required
                className={inputClass}
              >
                <option value="">선택</option>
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
                나이스 명단으로 미리 등록할 때만 비워 두세요.
              </span>
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">아이디 (선택)</span>
              <input
                type="text"
                maxLength={50}
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                placeholder="비워 두면 자동으로 만듭니다"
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
              placeholder="8자 이상"
              className={inputClass}
            />
            <PasswordComplexityHint
              password={initialPassword}
              username={loginId}
              email={email}
            />
            <span className="font-body text-body-sm text-on-surface-variant">
              비워 두면 자동으로 만들어 등록 직후 한 번만 보여 줍니다.
            </span>
          </label>
        </fieldset>

        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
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
    </DialogFrame>
  );
}

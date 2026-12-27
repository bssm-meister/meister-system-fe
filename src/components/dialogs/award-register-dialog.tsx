"use client";

import { useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { apiPost, normalizeDate, todayKstIso, useAcademicYear } from "@/lib/api";

export type AwardRegisterData = {
  studentIds?: number[];
  onSaved?: (serialNumbers: Array<{ student_id: number; serial_no: string }>) => void | Promise<void>;
};

type AwardResult = {
  awarded_students_count: number;
  stage: "AWARDED";
  serial_numbers: Array<{ student_id: number; serial_no: string }>;
};

export default function AwardRegisterDialog() {
  const data = useDialogData<AwardRegisterData>({});
  const { close } = useDialog();
  const { year } = useAcademicYear();

  const [studentIdsInput, setStudentIdsInput] = useState(
    (data.studentIds ?? []).join(", "),
  );
  const [awardDate, setAwardDate] = useState(todayKstIso());
  const [serialPrefix, setSerialPrefix] = useState(`BSSM-MEISTER-${year}`);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AwardResult | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsedIds = studentIdsInput
      .split(/[,\s]+/)
      .map((token) => token.trim())
      .filter(Boolean)
      .map((token) => Number(token));

    if (
      parsedIds.length === 0 ||
      parsedIds.some((id) => !Number.isInteger(id) || id < 1 || id > 2147483647)
    ) {
      setError("유효한 3학년 학생 ID를 쉼표 또는 공백으로 구분해 입력하세요.");
      return;
    }
    const uniqueIds = Array.from(new Set(parsedIds));
    const normalizedDate = normalizeDate(awardDate);
    if (!normalizedDate) {
      setError("수여일 형식(YYYY-MM-DD)이 올바르지 않습니다.");
      return;
    }
    const prefix = serialPrefix.trim();
    if (prefix && !/^[A-Za-z0-9_-]+$/.test(prefix)) {
      setError("인증서 일련번호 접두사는 영문·숫자·밑줄(_)·하이픈(-)만 사용할 수 있습니다.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setResult(null);
    try {
      // BE SUB-16 AwardRequest: { student_ids, award_date, serial_prefix?, year? }
      const res = await apiPost<AwardResult>("/submissions/award", {
        student_ids: uniqueIds,
        award_date: normalizedDate,
        ...(prefix ? { serial_prefix: prefix } : {}),
        year,
      });
      setResult(res);
      await data.onSaved?.(res.serial_numbers);
    } catch (err) {
      setError(err instanceof Error ? err.message : "인증서 공식 수여 처리 중 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="award-register-title"
      describedBy="award-register-desc"
      className="max-w-[580px]"
    >
      <DialogHeader
        titleId="award-register-title"
        title="인증서 공식 수여 등록 (SUB-16)"
        descriptionId="award-register-desc"
        description="관리자 전용 · 위원회 심의가 완료된 3학년 적격 학생에게 공식 인증서 일련번호를 발급합니다"
      />
      <form aria-busy={isSubmitting} onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
          >
            <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
            <span className="min-w-0 break-words">{error}</span>
          </div>
        ) : null}
        {result ? (
          <div
            role="status"
            className="rounded-md bg-success-container text-on-success-container p-gutter-md flex flex-col gap-gutter-xs"
          >
            <span className="font-label text-label-lg">
              공식 수여 완료 ({result.awarded_students_count}명 · 단계 {result.stage})
            </span>
            <ul className="font-mono text-mono-sm flex flex-col gap-0.5 max-h-36 overflow-y-auto tabular-nums">
              {result.serial_numbers.map((item) => (
                <li key={item.student_id}>
                  학생 #{item.student_id} → {item.serial_no}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <fieldset disabled={isSubmitting} className="contents">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="award-student-ids" className="font-label text-label-md text-on-surface">
              수여 대상 학생 ID 목록 (쉼표/공백 구분)
            </label>
            <textarea
              id="award-student-ids"
              rows={3}
              required
              value={studentIdsInput}
              onChange={(event) => setStudentIdsInput(event.target.value)}
              placeholder="예: 101, 102, 103"
              className="w-full px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-mono text-body-sm text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="award-date" className="font-label text-label-md text-on-surface">
                수여일 (award_date)
              </label>
              <input
                id="award-date"
                type="date"
                required
                value={awardDate}
                onChange={(event) => setAwardDate(event.target.value)}
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="award-prefix" className="font-label text-label-md text-on-surface">
                일련번호 접두사 (선택)
              </label>
              <input
                id="award-prefix"
                type="text"
                maxLength={70}
                pattern="^[A-Za-z0-9_-]+$"
                value={serialPrefix}
                onChange={(event) => setSerialPrefix(event.target.value)}
                placeholder={`BSSM-MEISTER-${year}`}
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-mono text-body-sm text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
          <div className="rounded-md bg-tertiary-container/60 text-on-tertiary-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
            <Icon name="info" className="text-[18px] shrink-0 mt-0.5" />
            <p className="font-body text-body-sm text-pretty">
              3학년 졸업 인증 적격 기준을 충족하고 모든 미완료 실적이 위원회 심의 완료(7) 상태여야
              수여됩니다. 수여 후 실적은 8 · 수여 단계로 전환됩니다.
            </p>
          </div>
          <DialogFooter>
            <Button variant="text" size="compact" pill onClick={close}>
              닫기
            </Button>
            <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
              <Icon name="workspace_premium" className="text-[18px]" />
              {isSubmitting ? "수여 중..." : "공식 수여 발급"}
            </Button>
          </DialogFooter>
        </fieldset>
      </form>
    </DialogFrame>
  );
}

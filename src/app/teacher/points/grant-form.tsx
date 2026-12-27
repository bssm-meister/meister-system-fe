"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ApiError, normalizeDate, pointsApi, todayKstIso } from "@/lib/api";
import type { RuleView } from "@/lib/api/endpoints/points";
import { cn } from "@/lib/cn";

export type TeacherStudentOption = {
  student_id: number;
  name: string;
  grade: number;
  class_no: number;
  number: number;
};

const fieldClass =
  "w-full min-h-10 pl-gutter-sm py-gutter-xs rounded-sm lg:rounded-md border border-outline-variant lg:border-outline-variant/50 bg-surface-container-low font-body text-body-md text-on-surface focus:outline-hidden focus:ring-2 focus:ring-primary/40";

type GrantFormProps = {
  students: TeacherStudentOption[];
  rules: RuleView[];
  onGranted: () => void;
};

function formatStudentCode(student: TeacherStudentOption): string {
  return `${student.grade}${student.class_no}${String(student.number).padStart(2, "0")}`;
}

/** 학생과 생활규정 항목을 골라 정해진 점수를 부여한다 (단건 / BE-4a 다중 일괄). */
export function GrantForm({ students, rules, onGranted }: GrantFormProps) {
  const [targetIds, setTargetIds] = useState<number[]>([]);
  const [ruleCode, setRuleCode] = useState("");
  const [occurredAt, setOccurredAt] = useState(todayKstIso());
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const effectiveRuleCode = ruleCode || rules[0]?.code || "";
  const rule = rules.find(({ code }) => code === effectiveRuleCode) ?? null;
  const targets = students.filter(({ student_id }) => targetIds.includes(student_id));
  const others = students.filter(({ student_id }) => !targetIds.includes(student_id));

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    setError(null);
    setNotice(null);

    if (targets.length === 0) {
      setError("대상 학생을 1명 이상 선택해 주세요.");
      return;
    }
    if (!rule) {
      setError("생활규정 항목을 선택해 주세요.");
      return;
    }
    const isoDate = normalizeDate(occurredAt);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
      setError("발생일을 YYYY-MM-DD 형식으로 입력해 주세요.");
      return;
    }
    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      setError("부여 사유를 반드시 입력해 주세요.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payloadBase = {
        rule_code: rule.code,
        reason: trimmedReason,
        occurred_at: isoDate,
        related_area: rule.related_area ?? null,
      };
      if (targets.length > 1) {
        const res = await pointsApi.createBatch({
          student_ids: targets.map((t) => t.student_id),
          ...payloadBase,
        });
        setNotice(`${res.success_count}명에게 상벌점을 일괄 부여했습니다.`);
      } else {
        await pointsApi.create({
          student_id: targets[0].student_id,
          ...payloadBase,
        });
        setNotice(`${targets[0].name} 학생에게 상벌점을 부여했습니다.`);
      }
      setReason("");
      setTargetIds([]);
      onGranted();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "상벌점 부여 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      aria-label="생활규정 기반 상벌점 부여"
      aria-busy={isSubmitting}
      onSubmit={(event) => void handleSubmit(event)}
      className="lg:w-[300px] xl:w-[340px] lg:shrink-0 bg-surface-container-lowest rounded-md lg:rounded-lg border border-outline-variant/60 lg:border-0 p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md"
    >
      <h2 className="font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface">
        생활규정 기반 상벌점
      </h2>
      {error ? (
        <div
          role="alert"
          className="rounded-sm bg-error-container text-error px-gutter-sm py-gutter-xs font-body text-body-sm"
        >
          {error}
        </div>
      ) : null}
      {notice ? (
        <div
          role="status"
          className="rounded-sm bg-success-container text-on-success-container px-gutter-sm py-gutter-xs font-body text-body-sm"
        >
          {notice}
        </div>
      ) : null}
      <fieldset disabled={isSubmitting} className="contents">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface-variant">대상 학생</span>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            {targets.map((student) => (
              <Badge key={student.student_id} tone="serenity" className="gap-gutter-xs tabular-nums">
                {student.name} {formatStudentCode(student)}
                <button
                  type="button"
                  aria-label={`${student.name} 선택 해제`}
                  onClick={() =>
                    setTargetIds((ids) => ids.filter((id) => id !== student.student_id))
                  }
                  className="inline-flex items-center justify-center opacity-80 hover:opacity-100"
                >
                  <Icon name="close" className="text-[14px]" />
                </button>
              </Badge>
            ))}
            {others.length > 0 ? (
              <div className="relative inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-sm lg:rounded-md text-primary hover:bg-primary-soft font-label text-label-md transition-colors duration-state-change has-focus-visible:ring-2 has-focus-visible:ring-primary">
                <Icon name="add" className="text-[16px]" />
                <span aria-hidden="true">학생 추가</span>
                <select
                  aria-label="학생 추가"
                  value=""
                  onChange={(event) => {
                    const nextId = Number(event.target.value);
                    if (Number.isInteger(nextId) && nextId > 0) {
                      setTargetIds((ids) => (ids.includes(nextId) ? ids : [...ids, nextId]));
                    }
                  }}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                >
                  <option value="" disabled>
                    학생 선택
                  </option>
                  {others.map((student) => (
                    <option key={student.student_id} value={student.student_id}>
                      {student.name} {formatStudentCode(student)}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
          </div>
          {students.length === 0 ? (
            <span className="font-body text-body-sm text-on-surface-variant">
              선택 가능한 학생 목록이 없습니다.
            </span>
          ) : null}
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="rule-select" className="font-label text-label-md text-on-surface-variant">
            생활규정 항목
          </label>
          <select
            id="rule-select"
            className={cn(fieldClass, "pr-gutter-xl")}
            value={effectiveRuleCode}
            onChange={(event) => setRuleCode(event.target.value)}
          >
            {rules.length === 0 ? <option value="">등록된 규정 없음</option> : null}
            {rules.map((item) => (
              <option key={item.code} value={item.code}>
                {item.related_area ? `${item.related_area} · ` : ""}
                {item.name} ({item.code})
              </option>
            ))}
          </select>
        </div>
        {rule ? (
          <div className="bg-surface-container-low rounded-sm lg:rounded-md p-gutter-sm lg:p-gutter-md flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <Badge tone={rule.type === "MERIT" ? "primary" : "error"}>
                {rule.type === "MERIT" ? "상점" : "벌점"}
              </Badge>
              <span
                className={cn(
                  "font-headline text-headline-md lg:text-headline-lg tabular-nums",
                  rule.type === "MERIT" ? "text-primary" : "text-error",
                )}
              >
                {rule.type === "MERIT"
                  ? `+${Math.abs(rule.points)}`
                  : `−${Math.abs(rule.points)}`}
              </span>
            </div>
            <span className="font-label text-label-md text-on-surface-variant">규정 고정 점수</span>
          </div>
        ) : null}
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="occurred-date" className="font-label text-label-md text-on-surface-variant">
            발생일 (필수)
          </label>
          <div className="relative">
            <input
              id="occurred-date"
              name="date"
              type="text"
              required
              placeholder="YYYY-MM-DD"
              value={occurredAt}
              onChange={(event) => setOccurredAt(event.target.value)}
              onBlur={() => setOccurredAt((current) => normalizeDate(current))}
              className={cn(fieldClass, "pr-9 tabular-nums")}
            />
            <Icon
              name="calendar_today"
              className="text-[18px] text-on-surface-variant absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
          </div>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="grant-reason" className="font-label text-label-md text-on-surface-variant">
            부여 사유 (필수)
          </label>
          <textarea
            id="grant-reason"
            name="reason"
            required
            rows={2}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="구체적인 부여 사유를 입력해 주세요"
            className="w-full px-gutter-sm py-gutter-xs rounded-sm lg:rounded-md border border-outline-variant lg:border-outline-variant/50 bg-surface-container-low font-body text-body-md text-on-surface focus:outline-hidden focus:ring-2 focus:ring-primary/40 resize-none"
          />
        </div>
        <Button
          type="submit"
          variant="primary"
          size="md"
          disabled={isSubmitting || targets.length === 0 || !rule}
          className="w-full max-lg:rounded-sm"
        >
          {isSubmitting
            ? "부여 중..."
            : targets.length > 1
              ? `${targets.length}명 상벌점 일괄 부여`
              : "상벌점 부여"}
        </Button>
      </fieldset>
    </form>
  );
}

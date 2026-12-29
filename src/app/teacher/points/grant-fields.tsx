"use client";

import { useId, useState } from "react";
import { PastYearHint } from "@/components/shell/past-year-notice";
import { ErrorNotice } from "@/components/ui/error-notice";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";
import { Badge } from "@/components/ui/badge";
import { ApiError, pointsApi, todayKstIso, useAcademicYear } from "@/lib/api";
import type { PointType } from "@/lib/api/endpoints/points";
import { cn } from "@/lib/cn";
import { notifyDataChanged } from "@/lib/data-events";
import { formatPoints, pointLabel, pointTextClass, pointTone } from "@/lib/points";
import { Field, fieldClass, FormError } from "../form-parts";
import {
  BatchOutcomeNotice,
  failedStudents,
  readBatchOutcome,
  type BatchOutcome,
} from "../students/batch-outcome";
import { StudentPicker } from "../students/student-picker";
import type { StudentOption } from "../students/students";
import type { StudentDirectory } from "../students/use-student-directory";

const ruleGroups: PointType[] = ["MERIT", "DEMERIT"];

/** 상벌점 부여의 입력과 저장. 상벌점 화면의 폼과 학생 상세의 다이얼로그가 함께 쓴다. */
export function usePointsGrant(
  initialStudents: StudentOption[],
  /** 고른 학생 모두에게 부여했을 때 화면에 알릴 말을 넘긴다. */
  onDone: (message: string) => void,
) {
  const { year } = useAcademicYear();
  const rules = useKeyedLoad(`point-rules:${year}`, () =>
    pointsApi.listRules({ year, is_active: true }),
  );

  const [students, setStudents] = useState(initialStudents);
  const [ruleCode, setRuleCode] = useState("");
  const [occurredAt, setOccurredAt] = useState(todayKstIso);
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<BatchOutcome | null>(null);

  const rule = rules.data?.find(({ code }) => code === ruleCode) ?? null;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (isSubmitting) return;
    setOutcome(null);
    const trimmedReason = reason.trim();
    const problem =
      students.length === 0
        ? "대상 학생을 1명 이상 골라 주세요."
        : !rule
          ? "생활규정 항목을 골라 주세요."
          : !occurredAt
            ? "발생일을 입력해 주세요."
            : occurredAt > todayKstIso()
              ? "발생일은 오늘보다 늦을 수 없습니다."
              : !trimmedReason
                ? "부여 사유를 입력해 주세요."
                : null;
    setError(problem);
    if (problem || !rule) return;

    const body = {
      rule_code: rule.code,
      reason: trimmedReason,
      occurred_at: occurredAt,
      related_area: rule.related_area ?? null,
    };
    const what = `${pointLabel[rule.type]} ${Math.abs(rule.points)}점`;

    setIsSubmitting(true);
    try {
      let result: BatchOutcome | null = null;
      if (students.length === 1) {
        await pointsApi.create({ student_id: students[0].student_id, ...body });
      } else {
        const res = await pointsApi.createBatch({
          student_ids: students.map((student) => student.student_id),
          ...body,
        });
        result = readBatchOutcome(
          students,
          (res.items ?? []).map((item) => item.student_id),
          res.success_count,
        );
      }
      if (!result || result.succeeded > 0) notifyDataChanged("points");
      if (result) {
        setOutcome(result);
        setStudents(failedStudents(result));
        return;
      }
      setStudents([]);
      setReason("");
      onDone(
        students.length > 1
          ? `학생 ${students.length}명에게 ${what}을 부여했습니다.`
          : `${students[0].name} 학생에게 ${what}을 부여했습니다.`,
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "상벌점을 부여하지 못했습니다. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return {
    rules,
    rule,
    students,
    setStudents,
    ruleCode,
    setRuleCode,
    occurredAt,
    setOccurredAt,
    reason,
    setReason,
    isSubmitting,
    error,
    outcome,
    submit,
    submitLabel: isSubmitting
      ? "부여 중..."
      : students.length === 0
        ? "학생을 골라 주세요"
        : !rule
          ? "생활규정 항목을 골라 주세요"
          : students.length > 1
        ? `${students.length}명에게 상벌점 부여`
        : "상벌점 부여",
  };
}

export function PointsGrantFields({
  grant,
  directory,
  className,
  children,
}: {
  grant: ReturnType<typeof usePointsGrant>;
  directory: StudentDirectory;
  /** 학생 목록과 나머지 입력칸을 놓는 방법 */
  className?: string;
  /** 입력칸 아래에 둘 단추 */
  children?: React.ReactNode;
}) {
  const id = useId();
  const { rules, rule } = grant;

  return (
    <>
      {grant.error ? <FormError message={grant.error} /> : null}
      {grant.outcome ? <BatchOutcomeNotice outcome={grant.outcome} /> : null}
      <fieldset disabled={grant.isSubmitting} className="contents">
        <div className={cn("flex flex-col gap-gutter-md", className)}>
          <StudentPicker
            directory={directory}
            selected={grant.students}
            onChange={grant.setStudents}
            withDemeritFilter
          />
          <div className="min-w-0 flex flex-col gap-gutter-md">
            {rules.error ? <ErrorNotice onRetry={rules.reload}>{rules.error}</ErrorNotice> : null}
            <PastYearHint what="생활규정" />
            <Field label="생활규정 항목 (필수)" htmlFor={`${id}-rule`}>
              <select
                id={`${id}-rule`}
                required
                value={grant.ruleCode}
                onChange={(event) => grant.setRuleCode(event.target.value)}
                className={fieldClass}
              >
                <option value="">
                  {rules.isLoading
                    ? "불러오는 중..."
                    : rules.data?.length === 0
                      ? "등록된 생활규정이 없습니다"
                      : "항목을 골라 주세요"}
                </option>
                {ruleGroups.map((type) => {
                  const items = rules.data?.filter((item) => item.type === type) ?? [];
                  return items.length > 0 ? (
                    <optgroup key={type} label={pointLabel[type]}>
                      {items.map((item) => (
                        <option key={item.code} value={item.code}>
                          {item.name} ({formatPoints(type, item.points)}점)
                        </option>
                      ))}
                    </optgroup>
                  ) : null;
                })}
              </select>
            </Field>
            {rule ? (
              <p className="flex items-center gap-gutter-sm font-body text-body-sm text-on-surface-variant">
                <Badge tone={pointTone[rule.type]}>{pointLabel[rule.type]}</Badge>
                <span
                  className={cn("font-title text-title-md tabular-nums", pointTextClass[rule.type])}
                >
                  {formatPoints(rule.type, rule.points)}점
                </span>
                규정에 정해진 점수입니다.
              </p>
            ) : null}
            <Field label="발생일 (필수)" htmlFor={`${id}-date`}>
              <input
                id={`${id}-date`}
                type="date"
                required
                max={todayKstIso()}
                value={grant.occurredAt}
                onChange={(event) => grant.setOccurredAt(event.target.value)}
                className={cn(fieldClass, "tabular-nums")}
              />
            </Field>
            <Field label="부여 사유 (필수)" htmlFor={`${id}-reason`}>
              <textarea
                id={`${id}-reason`}
                required
                rows={2}
                value={grant.reason}
                onChange={(event) => grant.setReason(event.target.value)}
                placeholder="예: 21:30 기숙사 인원 점검 미참석"
                className={fieldClass}
              />
            </Field>
            {children}
          </div>
        </div>
      </fieldset>
    </>
  );
}

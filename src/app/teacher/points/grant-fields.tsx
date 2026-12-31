"use client";

import { useId, useMemo, useState } from "react";
import { PastYearHint } from "@/components/shell/past-year-notice";
import { ErrorNotice } from "@/components/ui/error-notice";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";
import { Badge } from "@/components/ui/badge";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { ApiError, pointsApi, todayKstIso, useAcademicYear } from "@/lib/api";
import type { PointType, RuleView } from "@/lib/api/endpoints/points";
import { cn } from "@/lib/cn";
import { notifyDataChanged } from "@/lib/data-events";
import {
  formatPoints,
  parseRulePointOptions,
  pointLabel,
  pointTextClass,
  pointTone,
  type RulePointOptions,
} from "@/lib/points";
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

export type SelectedPointRule = {
  rule: RuleView;
  options: RulePointOptions | null;
  absPoints: number;
};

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
  const [pointType, setPointTypeState] = useState<PointType>("MERIT");
  const [selectedMap, setSelectedMap] = useState<Record<string, number | null>>({});
  const [ruleQuery, setRuleQuery] = useState("");
  const [occurredAt, setOccurredAt] = useState(todayKstIso);
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<BatchOutcome | null>(null);

  const selectedRules: SelectedPointRule[] = useMemo(() => {
    const all = rules.data ?? [];
    return all
      .filter((item) => item.type === pointType && Object.prototype.hasOwnProperty.call(selectedMap, item.code))
      .map((item) => {
        const opts = parseRulePointOptions(item);
        const picked = selectedMap[item.code];
        const base = Math.abs(item.points);
        const absPoints = opts && picked !== null && opts.options.includes(picked) ? picked : base;
        return { rule: item, options: opts, absPoints };
      });
  }, [pointType, rules.data, selectedMap]);

  const rule = selectedRules[0]?.rule ?? null;
  const totalAbsPoints = Number(
    selectedRules.reduce((sum, entry) => sum + entry.absPoints, 0).toFixed(2),
  );

  function toggleRule(target: RuleView) {
    setSelectedMap((prev) => {
      if (Object.prototype.hasOwnProperty.call(prev, target.code)) {
        const next = { ...prev };
        delete next[target.code];
        return next;
      }
      const opts = parseRulePointOptions(target);
      const base = Math.abs(target.points);
      return {
        ...prev,
        [target.code]: opts ? (opts.options.includes(base) ? base : opts.options[0]) : null,
      };
    });
  }

  function setRulePoints(code: string, absPoints: number) {
    setSelectedMap((prev) => ({ ...prev, [code]: absPoints }));
  }

  function setPointType(nextType: PointType) {
    if (nextType === pointType) return;
    setPointTypeState(nextType);
    setSelectedMap({});
    setRuleQuery("");
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (isSubmitting) return;
    setOutcome(null);
    const trimmedReason = reason.trim();
    const problem =
      students.length === 0
        ? "대상 학생을 1명 이상 골라 주세요."
        : selectedRules.length === 0
          ? "생활규정 항목을 1개 이상 골라 주세요."
          : !occurredAt
            ? "발생일을 입력해 주세요."
            : occurredAt > todayKstIso()
              ? "발생일은 오늘보다 늦을 수 없습니다."
              : !trimmedReason
                ? "부여 사유를 입력해 주세요."
                : null;
    setError(problem);
    if (problem || selectedRules.length === 0) return;

    setIsSubmitting(true);
    let anySuccess = false;
    let lastBatchOutcome: BatchOutcome | null = null;
    try {
      for (const entry of selectedRules) {
        const body = {
          rule_code: entry.rule.code,
          reason: trimmedReason,
          occurred_at: occurredAt,
          related_area: entry.rule.related_area ?? null,
          ...(entry.options
            ? { points: entry.rule.type === "MERIT" ? entry.absPoints : -entry.absPoints }
            : {}),
        };
        if (students.length === 1) {
          await pointsApi.create({ student_id: students[0].student_id, ...body });
          anySuccess = true;
        } else {
          const res = await pointsApi.createBatch({
            student_ids: students.map((student) => student.student_id),
            ...body,
          });
          const batchResult = readBatchOutcome(
            students,
            (res.items ?? []).map((item) => item.student_id),
            res.success_count,
          );
          if (!batchResult || batchResult.succeeded > 0) anySuccess = true;
          if (batchResult && (batchResult.failed?.length ?? 0) > 0) {
            lastBatchOutcome = batchResult;
          }
        }
      }
      if (anySuccess) notifyDataChanged("points");
      if (lastBatchOutcome) {
        setOutcome(lastBatchOutcome);
        setStudents(failedStudents(lastBatchOutcome));
        return;
      }
      const what =
        selectedRules.length > 1
          ? `${pointLabel[pointType]} ${selectedRules.length}건 (총 ${totalAbsPoints}점)`
          : `${pointLabel[pointType]} ${selectedRules[0].absPoints}점`;
      const targetLabel =
        students.length > 1 ? `학생 ${students.length}명에게` : `${students[0].name} 학생에게`;
      setStudents([]);
      setSelectedMap({});
      setReason("");
      onDone(`${targetLabel} ${what}을 부여했습니다.`);
    } catch (err) {
      if (anySuccess) notifyDataChanged("points");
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
    selectedRules,
    totalAbsPoints,
    pointType,
    setPointType,
    ruleQuery,
    setRuleQuery,
    students,
    setStudents,
    toggleRule,
    setRulePoints,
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
        : selectedRules.length === 0
          ? `${pointLabel[pointType]} 항목을 골라 주세요`
          : students.length > 1
            ? `${students.length}명에게 ${pointLabel[pointType]} ${selectedRules.length}건 부여`
            : selectedRules.length > 1
              ? `${pointLabel[pointType]} ${selectedRules.length}건 부여`
              : `${pointLabel[pointType]} 부여`,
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
  const { rules, selectedRules } = grant;
  const keyword = grant.ruleQuery.trim().toLowerCase();
  const typeRules = (rules.data ?? []).filter((item) => item.type === grant.pointType);
  const filteredRules = keyword
    ? typeRules.filter(
        (item) =>
          item.name.toLowerCase().includes(keyword) ||
          (item.description ?? "").toLowerCase().includes(keyword),
      )
    : typeRules;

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
            <Field label="상점 · 벌점 구분 (필수)" htmlFor={`${id}-point-type`}>
              <SegmentedControl
                label="상점 · 벌점 구분"
                items={[{ label: "상점" }, { label: "벌점", tone: "error" }]}
                onChange={(index) => grant.setPointType(index === 1 ? "DEMERIT" : "MERIT")}
              />
            </Field>
            <Field label={`${pointLabel[grant.pointType]} 항목 (복수 선택 가능)`} htmlFor={`${id}-rule-search`}>
              <div className="flex flex-col gap-gutter-xs">
                <input
                  id={`${id}-rule-search`}
                  type="search"
                  value={grant.ruleQuery}
                  onChange={(event) => grant.setRuleQuery(event.target.value)}
                  placeholder={`${pointLabel[grant.pointType]} 항목 검색`}
                  className={fieldClass}
                />
                <div
                  role="group"
                  aria-label={`${pointLabel[grant.pointType]} 항목 선택`}
                  className="max-h-64 overflow-y-auto rounded-md border border-outline-variant/60 bg-surface-container-lowest divide-y divide-outline-variant/30"
                >
                  {rules.isLoading ? (
                    <p className="px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface-variant">
                      불러오는 중...
                    </p>
                  ) : filteredRules.length === 0 ? (
                    <p className="px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface-variant">
                      {typeRules.length === 0
                        ? `등록된 ${pointLabel[grant.pointType]} 규정이 없습니다`
                        : "검색 결과가 없습니다"}
                    </p>
                  ) : (
                    filteredRules.map((item) => {
                      const picked = selectedRules.find((entry) => entry.rule.code === item.code);
                      const checked = Boolean(picked);
                      return (
                        <div
                          key={item.code}
                          className={cn(
                            "px-gutter-sm py-gutter-xs flex flex-col gap-gutter-xs",
                            checked && "bg-surface-container-low",
                          )}
                        >
                          <label className="flex items-start gap-gutter-sm cursor-pointer">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => grant.toggleRule(item)}
                              className="mt-1 size-4 accent-primary shrink-0"
                            />
                            <span className="min-w-0 flex-1 font-body text-body-sm text-on-surface">
                              {item.name}
                            </span>
                            <Badge tone={pointTone[item.type]} className="shrink-0 tabular-nums">
                              {formatPoints(item.type, picked?.absPoints ?? item.points)}점
                            </Badge>
                          </label>
                          {picked?.options ? (
                            <div className="pl-6 flex flex-col gap-1">
                              <div className="flex flex-wrap gap-1">
                                {picked.options.options.map((value) => {
                                  const active = picked.absPoints === value;
                                  return (
                                    <button
                                      key={value}
                                      type="button"
                                      aria-pressed={active}
                                      onClick={() => grant.setRulePoints(item.code, value)}
                                      className={cn(
                                        "min-h-7 px-gutter-sm rounded-full border font-label text-label-sm tabular-nums transition-colors",
                                        active
                                          ? item.type === "DEMERIT"
                                            ? "border-error bg-error text-on-error"
                                            : "border-primary bg-primary text-on-primary"
                                          : "border-outline-variant/60 bg-surface-container-lowest text-on-surface hover:bg-surface-container",
                                      )}
                                    >
                                      {formatPoints(item.type, value)}점
                                    </button>
                                  );
                                })}
                              </div>
                              <p className="font-body text-label-sm text-on-surface-variant">
                                {picked.options.hint}
                              </p>
                            </div>
                          ) : null}
                        </div>
                      );
                    })
                  )}
                </div>
                {selectedRules.length > 0 ? (
                  <p className="flex items-center gap-gutter-sm font-body text-body-sm text-on-surface-variant">
                    <span>선택 {selectedRules.length}건</span>
                    <span
                      className={cn(
                        "font-title text-title-sm tabular-nums",
                        pointTextClass[grant.pointType],
                      )}
                    >
                      총 {formatPoints(grant.pointType, grant.totalAbsPoints)}점
                    </span>
                  </p>
                ) : null}
              </div>
            </Field>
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

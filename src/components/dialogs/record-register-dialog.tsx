"use client";

import { useState } from "react";
import {
  getFixedScoreValue,
  getLookupTableOptions,
  mapCriteriaAreas,
  type ScoringTypeCode,
} from "@/app/admin/criteria/areas";
import { ErrorNotice } from "@/components/ui/error-notice";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";
import { checkScore } from "@/app/teacher/evidence/scores";
import { Field, fieldClass, FormError } from "@/app/teacher/form-parts";
import {
  BatchOutcomeNotice,
  failedStudents,
  type BatchOutcome,
} from "@/app/teacher/students/batch-outcome";
import { StudentPicker } from "@/app/teacher/students/student-picker";
import type { StudentOption } from "@/app/teacher/students/students";
import { useStudentDirectory } from "@/app/teacher/students/use-student-directory";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { PastYearHint } from "@/components/shell/past-year-notice";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import {
  ApiError,
  criteriaApi,
  parseNormalizedNumber,
  studentApi,
  submissionsApi,
  todayKstIso,
  useAcademicYear,
} from "@/lib/api";
import type { BatchGrantResult } from "@/lib/api/endpoints/submissions";
import { formatScore } from "@/lib/certification";
import { cn } from "@/lib/cn";
import { notifyDataChanged } from "@/lib/data-events";

type RecordItem = {
  item_id: number;
  area_id: number;
  name: string;
  max_score: number;
  /** 0이면 전체 학년 */
  target_grade: number;
  scoring_type?: ScoringTypeCode;
  rule_config?: Record<string, unknown> | null;
};

type EntryValues = { score: string; date: string; content: string };

/** 임시 항목을 만들러 갔다 돌아와도 이어서 쓸 수 있도록 넘기는 입력 내용 */
export type RecordDraft = {
  students: StudentOption[];
  areaId: number;
  item: RecordItem | null;
  /** 모든 학생에게 똑같이 적용할 값 */
  common: EntryValues;
  /** 학생 한 명에게만 다르게 적은 값 */
  overrides: Record<number, Partial<EntryValues>>;
};

export function emptyRecordDraft(students: StudentOption[] = []): RecordDraft {
  return {
    students,
    areaId: 0,
    item: null,
    common: { score: "", date: todayKstIso(), content: "" },
    overrides: {},
  };
}

export type RecordRegisterData = {
  /** 미리 골라 둘 학생 */
  students?: StudentOption[];
  draft?: RecordDraft;
};

/** 일괄 등록 결과에서 등록되지 않은 학생을 가려낸다. 모두 등록됐으면 null */
function readOutcome(students: StudentOption[], res: BatchGrantResult): BatchOutcome | null {
  if (!(res.failed_count > 0)) return null;
  const reasons = new Map<number, string | null>();
  for (const id of res.failed_student_ids ?? []) reasons.set(id, null);
  for (const failure of res.failures ?? []) {
    if (failure.student_id) reasons.set(failure.student_id, failure.message ?? null);
  }
  const failed = students.filter((student) => reasons.has(student.student_id));
  return {
    total: students.length,
    succeeded: students.length - res.failed_count,
    failed:
      failed.length === res.failed_count
        ? failed.map((student) => ({ student, reason: reasons.get(student.student_id) ?? null }))
        : null,
  };
}

export default function RecordRegisterDialog() {
  const data = useDialogData<RecordRegisterData>({});
  const { open } = useDialog();
  const { year } = useAcademicYear();
  const directory = useStudentDirectory();

  const [draft, setDraft] = useState(() => data.draft ?? emptyRecordDraft(data.students));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<BatchOutcome | null>(null);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  const criteria = useKeyedLoad(`criteria:${year}`, async () =>
    mapCriteriaAreas((await criteriaApi.getTree({ year })).areas),
  );
  const areas = criteria.data ?? [];
  const { students, areaId, item, common, overrides } = draft;
  const singleStudentId = students.length === 1 ? students[0].student_id : null;
  const approvedHistory = useKeyedLoad(
    singleStudentId !== null
      ? `record-dialog-approved:${singleStudentId}`
      : "record-dialog-approved:none",
    () =>
      singleStudentId !== null
        ? studentApi
            .submissions(singleStudentId, { status_code: 3, size: 50 })
            .then((res) => res.data.items)
        : Promise.resolve([]),
  );
  const existingApproved = approvedHistory.data ?? [];

  const items: RecordItem[] =
    areas.find((area) => area.area_id === areaId)?.items.filter((entry) => entry.is_active) ?? [];
  // 방금 만든 임시 항목은 기준표에 나오지 않을 수 있다.
  if (item && item.area_id === areaId && !items.some((entry) => entry.item_id === item.item_id)) {
    items.push(item);
  }

  const maxScore = item && item.max_score > 0 ? item.max_score : null;
  const isFixedItem = item?.scoring_type === 1;
  const fixedScore = isFixedItem ? getFixedScoreValue(item?.rule_config, item?.max_score) : null;
  const fixedScoreStr = fixedScore !== null ? String(fixedScore) : "";
  const lookupOptions =
    item?.scoring_type === 3 ? getLookupTableOptions(item?.rule_config) : [];
  const isLookupDropdown = item?.scoring_type === 3 && lookupOptions.length > 0;
  const hasOverride = students.some((student) => overrides[student.student_id]);
  const valuesOf = (student: StudentOption): EntryValues => {
    const merged = {
      ...common,
      ...overrides[student.student_id],
    };
    return isFixedItem && fixedScoreStr ? { ...merged, score: fixedScoreStr } : merged;
  };

  function patch(next: Partial<RecordDraft>) {
    setDraft((prev) => ({ ...prev, ...next }));
  }

  function patchCommon(next: Partial<EntryValues>) {
    setDraft((prev) => ({ ...prev, common: { ...prev.common, ...next } }));
  }

  function patchOverride(studentId: number, next: Partial<EntryValues>) {
    setDraft((prev) => ({
      ...prev,
      overrides: { ...prev.overrides, [studentId]: { ...prev.overrides[studentId], ...next } },
    }));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isSubmitting) return;
    setError(null);
    setOutcome(null);
    if (!item) {
      setError("인증 영역과 평가 항목을 골라 주세요.");
      return;
    }
    if (students.length === 0) {
      setError("대상 학생을 1명 이상 골라 주세요.");
      return;
    }
    for (const student of students) {
      const values = valuesOf(student);
      const problem =
        checkScore(values.score, maxScore) ??
        (!values.date
          ? "취득일을 입력해 주세요."
          : values.date > todayKstIso()
            ? "취득일은 오늘보다 늦을 수 없습니다."
            : null);
      if (problem) {
        setError(students.length > 1 ? `${student.name} ${student.code}: ${problem}` : problem);
        return;
      }
    }

    const entries = students.map((student) => {
      const values = valuesOf(student);
      return {
        student_id: student.student_id,
        score: parseNormalizedNumber(values.score),
        content: values.content.trim() || null,
        activity_date: values.date,
      };
    });

    setIsSubmitting(true);
    try {
      let result: BatchOutcome | null = null;
      if (entries.length === 1) {
        await submissionsApi.directGrant({ item_id: item.item_id, ...entries[0] });
      } else {
        result = readOutcome(
          students,
          await submissionsApi.batchGrant({ item_id: item.item_id, entries }),
        );
      }
      if (!result || result.succeeded > 0) notifyDataChanged("submissions");
      if (result) {
        setOutcome(result);
        patch({ students: failedStudents(result) });
      } else {
        setDoneMessage(
          students.length > 1
            ? `학생 ${students.length}명에게 ‘${item.name}’ 실적을 등록했습니다.`
            : `${students[0].name} 학생에게 ‘${item.name}’ 실적을 등록했습니다.`,
        );
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "실적을 등록하지 못했습니다. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (doneMessage) {
    return (
      <DialogFrame
        key="done"
        labelledBy="record-done-title"
        describedBy="record-done-desc"
        className="max-w-[440px]"
      >
        <DialogHeader
          titleId="record-done-title"
          title="실적을 등록했습니다"
          descriptionId="record-done-desc"
          description={doneMessage}
          icon="check_circle"
          tone="success"
          closable={false}
        />
        <DialogFooter>
          <Button
            variant="text"
            size="compact"
            pill
            onClick={() => {
              setDraft(emptyRecordDraft());
              setDoneMessage(null);
            }}
          >
            더 등록하기
          </Button>
          <Button size="md" pill closesDialog>
            확인
          </Button>
        </DialogFooter>
      </DialogFrame>
    );
  }

  return (
    <DialogFrame
      key="form"
      labelledBy="record-title"
      describedBy="record-desc"
      busy={isSubmitting}
      className="max-w-[740px]"
    >
      <DialogHeader
        titleId="record-title"
        title="실적 등록"
        descriptionId="record-desc"
        description="학생이 내지 않은 실적을 교사가 대신 등록합니다. 등록하면 심사 없이 바로 인정됩니다."
      />
      <form
        aria-busy={isSubmitting}
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-gutter-md"
      >
        {error ? <FormError message={error} /> : null}
        {outcome ? <BatchOutcomeNotice outcome={outcome} /> : null}
        {criteria.error ? <ErrorNotice onRetry={criteria.reload}>{criteria.error}</ErrorNotice> : null}
        <PastYearHint what="평가 항목" />
        <fieldset disabled={isSubmitting} className="contents">
          <div className="flex flex-col gap-gutter-xs">
            <div className="grid md:grid-cols-2 gap-gutter-md">
              <Field label="인증 영역 (필수)" htmlFor="record-area">
                <select
                  id="record-area"
                  required
                  value={areaId || ""}
                  onChange={(event) => patch({ areaId: Number(event.target.value), item: null })}
                  className={fieldClass}
                >
                  <option value="">
                    {criteria.isLoading ? "불러오는 중..." : "영역을 골라 주세요"}
                  </option>
                  {areas.map((area) => (
                    <option key={area.area_id} value={area.area_id}>
                      {area.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="평가 항목 (필수)" htmlFor="record-item">
                <select
                  id="record-item"
                  required
                  disabled={!areaId}
                  value={item?.item_id ?? ""}
                  onChange={(event) => {
                    const next = items.find((entry) => entry.item_id === Number(event.target.value));
                    const nextFixed =
                      next?.scoring_type === 1
                        ? getFixedScoreValue(next.rule_config, next.max_score)
                        : null;
                    const cleanedOverrides: Record<number, Partial<EntryValues>> = {};
                    for (const [idStr, ov] of Object.entries(overrides)) {
                      const rest: Partial<EntryValues> = {};
                      if (ov.date !== undefined) rest.date = ov.date;
                      if (ov.content !== undefined) rest.content = ov.content;
                      if (Object.keys(rest).length > 0) cleanedOverrides[Number(idStr)] = rest;
                    }
                    setDraft((prev) => ({
                      ...prev,
                      item: next
                        ? {
                            item_id: next.item_id,
                            area_id: areaId,
                            name: next.name,
                            max_score: next.max_score,
                            target_grade: next.target_grade,
                            scoring_type: next.scoring_type,
                            rule_config: next.rule_config,
                          }
                        : null,
                      common: {
                        ...prev.common,
                        score:
                          next?.scoring_type === 1
                            ? nextFixed !== null
                              ? String(nextFixed)
                              : ""
                            : next?.scoring_type === 3
                              ? ""
                              : prev.common.score,
                      },
                      overrides: cleanedOverrides,
                    }));
                  }}
                  className={cn(fieldClass, "disabled:opacity-60")}
                >
                  <option value="">
                    {areaId ? "항목을 골라 주세요" : "영역을 먼저 골라 주세요"}
                  </option>
                  {items.map((entry) => (
                    <option key={entry.item_id} value={entry.item_id}>
                      {entry.target_grade ? `${entry.target_grade}학년 ` : ""}
                      {entry.name}
                      {entry.max_score > 0 ? ` (최대 ${entry.max_score}점)` : ""}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Button
              variant="text"
              size="compact"
              label="md"
              onClick={() => open("temp-item-create", { data: { draft } })}
              className="self-start gap-gutter-xs -ml-gutter-sm whitespace-normal text-left"
            >
              <Icon name="note_add" className="text-[16px]" />
              맞는 항목이 없으면 임시 항목 만들기
            </Button>
          </div>

          <StudentPicker
            directory={directory}
            selected={students}
            onChange={(next) => patch({ students: next })}
          />

          {singleStudentId !== null && existingApproved.length > 0 ? (
            <details className="rounded-md border border-outline-variant/50 bg-surface-container-low/60 px-gutter-md py-gutter-sm">
              <summary className="cursor-pointer font-label text-label-md text-on-surface flex items-center justify-between gap-gutter-xs">
                <span>
                  {students[0].name} 학생의 기존 승인 실적 ({existingApproved.length}건 · 중복 확인)
                </span>
              </summary>
              <ul className="mt-gutter-sm divide-y divide-outline-variant/30 max-h-48 overflow-y-auto">
                {existingApproved.map((entry) => {
                  const label = entry.detail || entry.item_name || "제목 없는 실적";
                  return (
                    <li key={entry.submission_id} className="py-1.5 flex flex-col gap-0.5">
                      <span className="font-body text-body-sm text-on-surface font-medium">
                        {label}
                        {entry.score !== null ? ` (${formatScore(entry.score)})` : ""}
                      </span>
                      <span className="font-label text-label-md text-on-surface-variant">
                        {entry.area_name}
                        {entry.achieved_value && entry.achieved_value !== label
                          ? ` · ${entry.achieved_value}`
                          : ""}
                        {entry.reviewer_name ? ` · 승인자: ${entry.reviewer_name}` : ""}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </details>
          ) : null}

          <div className="grid grid-cols-2 md:grid-cols-[8rem_10rem_1fr] gap-gutter-md">
            <Field
              label={
                isFixedItem
                  ? "점수 (고정 배점)"
                  : isLookupDropdown
                    ? "점수 (급간 선택)"
                    : maxScore === null
                      ? "점수 (필수)"
                      : `점수 (최대 ${maxScore})`
              }
              htmlFor="record-score"
            >
              {isFixedItem ? (
                <input
                  id="record-score"
                  type="number"
                  disabled
                  value={fixedScoreStr || common.score}
                  className={cn(fieldClass, "tabular-nums disabled:opacity-75")}
                />
              ) : isLookupDropdown ? (
                <select
                  id="record-score"
                  value={common.score}
                  onChange={(event) => patchCommon({ score: event.target.value })}
                  className={cn(fieldClass, "tabular-nums")}
                >
                  <option value="">급간·등급 선택</option>
                  {lookupOptions.map((opt) => (
                    <option key={opt.value} value={String(opt.score)}>
                      {opt.displayText}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="record-score"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="0.01"
                  value={common.score}
                  onChange={(event) => patchCommon({ score: event.target.value })}
                  className={cn(fieldClass, "tabular-nums")}
                />
              )}
            </Field>
            <Field label="취득일 (필수)" htmlFor="record-date">
              <input
                id="record-date"
                type="date"
                max={todayKstIso()}
                value={common.date}
                onChange={(event) => patchCommon({ date: event.target.value })}
                className={cn(fieldClass, "tabular-nums")}
              />
            </Field>
            <Field
              label="취득 내역 (선택)"
              htmlFor="record-content"
              className="max-md:col-span-2"
            >
              <input
                id="record-content"
                type="text"
                maxLength={200}
                value={common.content}
                onChange={(event) => patchCommon({ content: event.target.value })}
                placeholder="예: 교내 해커톤 대상"
                className={fieldClass}
              />
            </Field>
          </div>

          {students.length > 1 || hasOverride ? (
            <section className="flex flex-col gap-gutter-xs">
              <h2 className="font-label text-label-md text-on-surface">학생별로 다르면 고치기</h2>
              <ul className="rounded-md border border-outline-variant/50 bg-surface-container-lowest divide-y divide-outline-variant/30 max-h-72 overflow-y-auto">
                {students.map((student) => {
                  const values = valuesOf(student);
                  const name = `${student.name} ${student.code}`;
                  return (
                    <li
                      key={student.student_id}
                      className="px-gutter-md py-gutter-sm grid grid-cols-2 md:grid-cols-[7rem_5rem_9.5rem_1fr] items-center gap-gutter-xs"
                    >
                      <span className="max-md:col-span-2 font-body text-body-md text-on-surface tabular-nums">
                        {name}
                      </span>
                      {isFixedItem ? (
                        <input
                          type="number"
                          disabled
                          value={fixedScoreStr || values.score}
                          aria-label={`${name} 점수`}
                          className={cn(rowInputClass, "tabular-nums disabled:opacity-75")}
                        />
                      ) : isLookupDropdown ? (
                        <select
                          value={values.score}
                          onChange={(event) =>
                            patchOverride(student.student_id, { score: event.target.value })
                          }
                          aria-label={`${name} 점수`}
                          className={cn(rowInputClass, "tabular-nums")}
                        >
                          <option value="">급간 선택</option>
                          {lookupOptions.map((opt) => (
                            <option key={opt.value} value={String(opt.score)}>
                              {opt.displayText}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="number"
                          inputMode="decimal"
                          min={0}
                          step="0.01"
                          value={values.score}
                          onChange={(event) =>
                            patchOverride(student.student_id, { score: event.target.value })
                          }
                          aria-label={`${name} 점수`}
                          placeholder="점수"
                          className={cn(rowInputClass, "tabular-nums")}
                        />
                      )}
                      <input
                        type="date"
                        max={todayKstIso()}
                        value={values.date}
                        onChange={(event) =>
                          patchOverride(student.student_id, { date: event.target.value })
                        }
                        aria-label={`${name} 취득일`}
                        className={cn(rowInputClass, "tabular-nums")}
                      />
                      <input
                        type="text"
                        maxLength={200}
                        value={values.content}
                        onChange={(event) =>
                          patchOverride(student.student_id, { content: event.target.value })
                        }
                        aria-label={`${name} 취득 내역`}
                        placeholder="취득 내역"
                        className={cn(rowInputClass, "max-md:col-span-2")}
                      />
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}
        </fieldset>
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button
            size="md"
            pill
            type="submit"
            disabled={isSubmitting || students.length === 0 || !item}
            className="gap-gutter-sm"
          >
            <Icon name="check_circle" className="text-[18px]" />
            {isSubmitting
              ? "등록 중..."
              : !item
                ? "평가 항목을 골라 주세요"
                : students.length === 0
                  ? "학생을 골라 주세요"
                  : students.length > 1
                ? `${students.length}명 실적 등록`
                : "실적 등록"}
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

const rowInputClass =
  "w-full min-w-0 min-h-10 px-gutter-sm rounded-sm border border-outline-variant/50 bg-surface-container-lowest font-body text-body-sm text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20";

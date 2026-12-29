"use client";

import { useState } from "react";
import { SubmittedDialog } from "@/components/dialogs/submitted-dialog";
import { Field, fieldClass, FormError } from "@/app/teacher/form-parts";
import {
  BatchOutcomeNotice,
  failedStudents,
  readBatchOutcome,
  type BatchOutcome,
} from "@/app/teacher/students/batch-outcome";
import { StudentPicker } from "@/app/teacher/students/student-picker";
import type { StudentOption } from "@/app/teacher/students/students";
import { useStudentDirectory } from "@/app/teacher/students/use-student-directory";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { RadioCard } from "@/components/ui/radio-card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { ApiError, parseNormalizedNumber, todayKstIso, volunteerApi } from "@/lib/api";
import type {
  AssistantType,
  BatchGrantView,
  VolunteerLocationType,
} from "@/lib/api/endpoints/volunteer";
import { cn } from "@/lib/cn";
import { notifyDataChanged } from "@/lib/data-events";

export type VolunteerGrantData = {
  /** 처음에 고른 채로 열 봉사 종류 */
  kind?: "general" | "discipline";
  /** 미리 골라 둘 학생 */
  students?: StudentOption[];
};

/** 징계 봉사는 하루에 이 시간까지만 등록할 수 있다. */
const DISCIPLINE_DAILY_HOURS = 8;
const SCHOOL = "본교";

const assistantTypes: Array<{ value: AssistantType; label: string }> = [
  { value: "MEAL", label: "급식 도우미" },
  { value: "BROADCAST", label: "방송 도우미" },
  { value: "LIBRARY", label: "도서 도우미" },
  { value: "ENV", label: "환경 도우미" },
];

export default function VolunteerGrantDialog() {
  const data = useDialogData<VolunteerGrantData>({});
  const directory = useStudentDirectory();

  const [isDiscipline, setIsDiscipline] = useState(data.kind === "discipline");
  const [students, setStudents] = useState(data.students ?? []);
  const [activityDate, setActivityDate] = useState(todayKstIso);
  const [hours, setHours] = useState("");
  const [locationType, setLocationType] = useState<VolunteerLocationType>("INSCHOOL");
  const [isAssistant, setIsAssistant] = useState(false);
  const [assistantType, setAssistantType] = useState<AssistantType | "">("");
  const [title, setTitle] = useState("");
  const [organization, setOrganization] = useState(SCHOOL);
  const [content, setContent] = useState("");
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<BatchOutcome | null>(null);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  function changeLocation(next: VolunteerLocationType) {
    setLocationType(next);
    setOrganization((prev) =>
      next === "OUTSCHOOL" ? (prev === SCHOOL ? "" : prev) : prev || SCHOOL,
    );
  }

  function findProblem(value: number): string | null {
    if (students.length === 0) return "대상 학생을 1명 이상 골라 주세요.";
    if (!isDiscipline) {
      if (isAssistant && !assistantType) return "도우미 종류를 골라 주세요.";
      if (!title.trim() || !organization.trim() || !content.trim()) {
        return "활동명, 기관, 활동 내용을 모두 입력해 주세요.";
      }
    }
    if (!activityDate) return "활동일을 입력해 주세요.";
    if (activityDate > todayKstIso()) return "활동일은 오늘보다 늦을 수 없습니다.";
    if (!(value > 0) || !Number.isInteger(value * 2)) {
      return "시간은 0.5시간 단위로 0보다 크게 입력해 주세요.";
    }
    if (isDiscipline && value > DISCIPLINE_DAILY_HOURS) {
      return `징계 봉사는 하루 ${DISCIPLINE_DAILY_HOURS}시간까지 등록할 수 있습니다.`;
    }
    if (isDiscipline && !reason.trim()) return "징계 사유를 입력해 주세요.";
    return null;
  }

  /** 여러 명을 등록했으면 결과를, 한 명이면 null을 돌려준다. */
  async function save(value: number): Promise<BatchGrantView | null> {
    const ids = students.map((student) => student.student_id);
    if (isDiscipline) {
      const body = {
        volunteer_hours: value,
        activity_date: activityDate,
        reason: reason.trim(),
      };
      if (ids.length > 1) {
        return volunteerApi.penaltyOffsetBatch({ student_ids: ids, ...body });
      }
      await volunteerApi.penaltyOffset({ student_id: ids[0], ...body });
      return null;
    }
    const body = {
      title: title.trim(),
      location_type: locationType,
      category: isAssistant ? ("ASSISTANT" as const) : ("GENERAL" as const),
      assistant_type: isAssistant && assistantType ? assistantType : null,
      organization: organization.trim(),
      activity_date: activityDate,
      approved_hours: value,
      activity_content: content.trim(),
    };
    if (ids.length > 1) return volunteerApi.batchGrantRecords({ student_ids: ids, ...body });
    await volunteerApi.grantRecord({ student_id: ids[0], ...body });
    return null;
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isSubmitting) return;
    const value = parseNormalizedNumber(hours);
    const problem = findProblem(value);
    setError(problem);
    setOutcome(null);
    if (problem) return;

    setIsSubmitting(true);
    try {
      const res = await save(value);
      const result = res
        ? readBatchOutcome(
            students,
            (res.records ?? []).map((record) => record.student_id),
            res.success_count,
          )
        : null;
      if (!result || result.succeeded > 0) notifyDataChanged("volunteer");
      if (result) {
        setOutcome(result);
        setStudents(failedStudents(result));
        return;
      }
      const who =
        students.length > 1 ? `학생 ${students.length}명` : `${students[0].name} 학생`;
      setDoneMessage(
        isDiscipline
          ? `${who}의 징계 봉사 ${value}시간을 등록했습니다.`
          : `${who}에게 봉사시간 ${value}시간을 부여했습니다.`,
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "봉사시간을 등록하지 못했습니다. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (doneMessage) {
    return <SubmittedDialog title="봉사시간을 등록했습니다" description={doneMessage} />;
  }

  return (
    <DialogFrame
      labelledBy="vol-grant-title"
      describedBy="vol-grant-desc"
      busy={isSubmitting}
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="vol-grant-title"
        title={isDiscipline ? "징계 봉사 등록" : "봉사시간 부여"}
        descriptionId="vol-grant-desc"
        description={
          isDiscipline
            ? "선도위원회 처분으로 한 봉사를 기록합니다."
            : "고른 학생의 봉사시간으로 심사 없이 바로 인정됩니다."
        }
      />
      <form
        aria-busy={isSubmitting}
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-gutter-md"
      >
        {error ? <FormError message={error} /> : null}
        {outcome ? <BatchOutcomeNotice outcome={outcome} /> : null}
        <fieldset disabled={isSubmitting} className="contents">
          <SegmentedControl
            label="봉사 종류"
            defaultIndex={isDiscipline ? 1 : 0}
            items={[{ label: "일반 봉사" }, { label: "징계 봉사" }]}
            onChange={(index) => {
              setIsDiscipline(index === 1);
              setError(null);
            }}
          />
          {isDiscipline ? (
            <p
              role="note"
              className="rounded-md bg-warning-container text-on-warning-container px-gutter-md py-gutter-sm font-body text-body-sm text-pretty"
            >
              징계 봉사는 졸업에 필요한 봉사시간과 생활기록부 봉사 실적에 더하지 않습니다.
            </p>
          ) : null}
          <StudentPicker directory={directory} selected={students} onChange={setStudents} />

          {isDiscipline ? null : (
            <>
              <fieldset className="flex flex-col gap-gutter-xs">
                <legend className="font-label text-label-md text-on-surface mb-1">활동 구분</legend>
                <div className="grid grid-cols-2 gap-gutter-sm">
                  <RadioCard
                    name="vol-category"
                    value="GENERAL"
                    label="일반 활동"
                    checked={!isAssistant}
                    onChange={() => setIsAssistant(false)}
                  />
                  <RadioCard
                    name="vol-category"
                    value="ASSISTANT"
                    label="교내 도우미"
                    checked={isAssistant}
                    onChange={() => {
                      setIsAssistant(true);
                      changeLocation("INSCHOOL");
                    }}
                  />
                </div>
              </fieldset>
              {isAssistant ? (
                <Field label="도우미 종류 (필수)" htmlFor="vol-assistant">
                  <select
                    id="vol-assistant"
                    required
                    value={assistantType}
                    onChange={(event) => setAssistantType(event.target.value as AssistantType | "")}
                    className={fieldClass}
                  >
                    <option value="">종류를 골라 주세요</option>
                    {assistantTypes.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </Field>
              ) : (
                <fieldset className="flex flex-col gap-gutter-xs">
                  <legend className="font-label text-label-md text-on-surface mb-1">장소</legend>
                  <div className="grid grid-cols-2 gap-gutter-sm">
                    <RadioCard
                      name="vol-location"
                      value="INSCHOOL"
                      label="교내"
                      checked={locationType === "INSCHOOL"}
                      onChange={() => changeLocation("INSCHOOL")}
                    />
                    <RadioCard
                      name="vol-location"
                      value="OUTSCHOOL"
                      label="교외"
                      checked={locationType === "OUTSCHOOL"}
                      onChange={() => changeLocation("OUTSCHOOL")}
                    />
                  </div>
                </fieldset>
              )}
              <Field label="활동명 (필수)" htmlFor="vol-title">
                <input
                  id="vol-title"
                  type="text"
                  required
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="예: 학교 축제 운영 지원"
                  className={fieldClass}
                />
              </Field>
              <Field label="기관 (필수)" htmlFor="vol-org">
                <input
                  id="vol-org"
                  type="text"
                  required
                  value={organization}
                  onChange={(event) => setOrganization(event.target.value)}
                  className={fieldClass}
                />
              </Field>
            </>
          )}

          <div className="grid grid-cols-2 gap-gutter-md">
            <Field label="활동일 (필수)" htmlFor="vol-date">
              <input
                id="vol-date"
                type="date"
                required
                max={todayKstIso()}
                value={activityDate}
                onChange={(event) => setActivityDate(event.target.value)}
                className={cn(fieldClass, "tabular-nums")}
              />
            </Field>
            <Field label="시간 (필수)" htmlFor="vol-hours">
              <input
                id="vol-hours"
                type="number"
                inputMode="decimal"
                step="0.5"
                min="0.5"
                max={isDiscipline ? DISCIPLINE_DAILY_HOURS : undefined}
                required
                placeholder="0.5시간 단위"
                value={hours}
                onChange={(event) => setHours(event.target.value)}
                className={cn(fieldClass, "tabular-nums")}
              />
            </Field>
          </div>

          {isDiscipline ? (
            <Field label="징계 사유 (필수)" htmlFor="vol-reason">
              <input
                id="vol-reason"
                type="text"
                required
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="예: 기숙사 생활규정 위반에 따른 선도 처분"
                className={fieldClass}
              />
            </Field>
          ) : (
            <Field label="활동 내용 (필수)" htmlFor="vol-content">
              <textarea
                id="vol-content"
                required
                rows={2}
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder="예: 교내 행사 안내와 장비 정리를 도움"
                className={fieldClass}
              />
            </Field>
          )}
        </fieldset>
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button
            size="md"
            pill
            type="submit"
            disabled={isSubmitting || students.length === 0}
            className="gap-gutter-sm tabular-nums"
          >
            <Icon name="check_circle" className="text-[18px]" />
            {isSubmitting
              ? "등록 중..."
              : students.length === 0
                ? "학생을 골라 주세요"
                : `${students.length > 1 ? `${students.length}명 ` : ""}${isDiscipline ? "징계 봉사 등록" : "봉사시간 부여"}`}
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import {
  ApiError,
  type CohortScoringPolicy,
  defaultCohortScoringPolicy,
  useAcademicYear,
  volunteerApi,
} from "@/lib/api";
import { notifyDataChanged } from "@/lib/data-events";
import { useLatestRequest } from "@/lib/hooks/use-latest-request";

export type VolunteerCriteriaDialogData = {
  onSaved?: () => void;
};

type CohortDraft = {
  attendance_base_score: string;
  attendance_absence_penalty: string;
  attendance_minor_penalty: string;
  volunteer_mode: "COMBINED" | "SPLIT";
  volunteer_combined_max_hours: string;
  volunteer_combined_rate_per_hour: string;
  volunteer_inschool_max_hours: string;
  volunteer_inschool_rate_per_hour: string;
  volunteer_outschool_max_hours: string;
  volunteer_outschool_rate_per_hour: string;
  blood_donation_mode: "COMBINED" | "SEPARATE";
  blood_donation_points_per_visit: string;
  blood_donation_max_count: string;
  green_mileage_max_score: string;
  green_mileage_full_merit_points: string;
};

function toDraft(policy: CohortScoringPolicy): CohortDraft {
  return {
    attendance_base_score: String(policy.attendance_base_score),
    attendance_absence_penalty: String(policy.attendance_absence_penalty),
    attendance_minor_penalty: String(policy.attendance_minor_penalty),
    volunteer_mode: policy.volunteer_mode,
    volunteer_combined_max_hours: String(policy.volunteer_combined_max_hours),
    volunteer_combined_rate_per_hour: String(policy.volunteer_combined_rate_per_hour),
    volunteer_inschool_max_hours: String(policy.volunteer_inschool_max_hours),
    volunteer_inschool_rate_per_hour: String(policy.volunteer_inschool_rate_per_hour),
    volunteer_outschool_max_hours: String(policy.volunteer_outschool_max_hours),
    volunteer_outschool_rate_per_hour: String(policy.volunteer_outschool_rate_per_hour),
    blood_donation_mode: policy.blood_donation_mode,
    blood_donation_points_per_visit: String(policy.blood_donation_points_per_visit),
    blood_donation_max_count: String(policy.blood_donation_max_count),
    green_mileage_max_score: String(policy.green_mileage_max_score),
    green_mileage_full_merit_points:
      policy.green_mileage_full_merit_points != null
        ? String(policy.green_mileage_full_merit_points)
        : "",
  };
}

function parseBoundedNumber(
  raw: string,
  min: number,
  max: number,
  { integer = false }: { integer?: boolean } = {},
): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const n = Number(trimmed);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  if (integer && !Number.isInteger(n)) return null;
  return n;
}

function fromDraft(draft: CohortDraft): CohortScoringPolicy | null {
  const attendance_base_score = parseBoundedNumber(draft.attendance_base_score, 0, 100);
  const attendance_absence_penalty = parseBoundedNumber(draft.attendance_absence_penalty, 0, 100);
  const attendance_minor_penalty = parseBoundedNumber(draft.attendance_minor_penalty, 0, 100);
  const volunteer_combined_max_hours = parseBoundedNumber(
    draft.volunteer_combined_max_hours,
    0,
    999.5,
  );
  const volunteer_combined_rate_per_hour = parseBoundedNumber(
    draft.volunteer_combined_rate_per_hour,
    0,
    10,
  );
  const volunteer_inschool_max_hours = parseBoundedNumber(
    draft.volunteer_inschool_max_hours,
    0,
    999.5,
  );
  const volunteer_inschool_rate_per_hour = parseBoundedNumber(
    draft.volunteer_inschool_rate_per_hour,
    0,
    10,
  );
  const volunteer_outschool_max_hours = parseBoundedNumber(
    draft.volunteer_outschool_max_hours,
    0,
    999.5,
  );
  const volunteer_outschool_rate_per_hour = parseBoundedNumber(
    draft.volunteer_outschool_rate_per_hour,
    0,
    10,
  );
  const blood_donation_points_per_visit = parseBoundedNumber(
    draft.blood_donation_points_per_visit,
    0,
    20,
  );
  const blood_donation_max_count = parseBoundedNumber(draft.blood_donation_max_count, 0, 20, {
    integer: true,
  });
  const green_mileage_max_score = parseBoundedNumber(draft.green_mileage_max_score, 0, 100);

  if (
    attendance_base_score === null ||
    attendance_absence_penalty === null ||
    attendance_minor_penalty === null ||
    volunteer_combined_max_hours === null ||
    volunteer_combined_rate_per_hour === null ||
    volunteer_inschool_max_hours === null ||
    volunteer_inschool_rate_per_hour === null ||
    volunteer_outschool_max_hours === null ||
    volunteer_outschool_rate_per_hour === null ||
    blood_donation_points_per_visit === null ||
    blood_donation_max_count === null ||
    green_mileage_max_score === null
  ) {
    return null;
  }

  const fullMeritRaw = draft.green_mileage_full_merit_points.trim();
  const fullMerit = fullMeritRaw === "" ? null : parseBoundedNumber(fullMeritRaw, 0, 100);
  if (fullMeritRaw !== "" && fullMerit === null) {
    return null;
  }

  return {
    attendance_base_score,
    attendance_absence_penalty,
    attendance_minor_penalty,
    volunteer_mode: draft.volunteer_mode,
    volunteer_combined_max_hours,
    volunteer_combined_rate_per_hour,
    volunteer_inschool_max_hours,
    volunteer_inschool_rate_per_hour,
    volunteer_outschool_max_hours,
    volunteer_outschool_rate_per_hour,
    blood_donation_mode: draft.blood_donation_mode,
    blood_donation_points_per_visit,
    blood_donation_max_count,
    green_mileage_max_score,
    green_mileage_full_merit_points: fullMerit,
  };
}

function cohortLabel(admissionYear: number, academicYear: number): string {
  const grade = academicYear - admissionYear + 1;
  if (grade >= 1 && grade <= 3) return `${admissionYear}년 입학 (${grade}학년)`;
  return `${admissionYear}년 입학`;
}

export default function VolunteerCriteriaDialog() {
  const { close } = useDialog();
  const { year } = useAcademicYear();
  const data = useDialogData<VolunteerCriteriaDialogData>({});

  const begin = useLatestRequest();
  const [grade1Hours, setGrade1Hours] = useState("");
  const [grade2Hours, setGrade2Hours] = useState("");
  const [grade3Hours, setGrade3Hours] = useState("");
  const [weekdayMax, setWeekdayMax] = useState("");
  const [weekdayReasonMax, setWeekdayReasonMax] = useState("");
  const [holidayMax, setHolidayMax] = useState("");
  const [assistantMax, setAssistantMax] = useState("");
  const [cohorts, setCohorts] = useState<Record<string, CohortDraft>>({});
  const [selectedCohort, setSelectedCohort] = useState<string>(() => String(year));
  /** 저장된 기준을 받은 뒤에만 고칠 수 있다. 받지 못한 채 저장하면 기준을 덮어쓰게 된다. */
  const [loadState, setLoadState] = useState<"loading" | "ready" | "failed">("loading");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const isCurrent = begin();
    try {
      const view = await volunteerApi.getCriteria({ year });
      if (!isCurrent()) return;
      setGrade1Hours(String(view.grade_1_goal_hours ?? view.graduation_goal_hours));
      setGrade2Hours(String(view.grade_2_goal_hours ?? view.graduation_goal_hours));
      setGrade3Hours(String(view.grade_3_goal_hours ?? view.graduation_goal_hours));
      setWeekdayMax(String(view.weekday_daily_cap_hours));
      setWeekdayReasonMax(String(view.weekday_max_special_cap_hours));
      setHolidayMax(String(view.holiday_daily_cap_hours));
      setAssistantMax(String(view.assistant_semester_cap_hours));

      const keys = new Set([String(year), String(year - 1), String(year - 2)]);
      const saved = view.cohort_scoring_policies ?? {};
      for (const k of Object.keys(saved)) keys.add(k);

      const nextCohorts: Record<string, CohortDraft> = {};
      for (const k of Array.from(keys).sort((a, b) => Number(b) - Number(a))) {
        nextCohorts[k] = toDraft(saved[k] ?? defaultCohortScoringPolicy(Number(k)));
      }
      setCohorts(nextCohorts);
      setSelectedCohort((prev) => (nextCohorts[prev] ? prev : String(year)));
      setLoadState("ready");
    } catch (err) {
      if (!isCurrent()) return;
      setError(err instanceof ApiError ? err.message : "봉사시간 기준을 불러오지 못했습니다.");
      setLoadState("failed");
    }
  }, [begin, year]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const cohortKeys = useMemo(
    () => Object.keys(cohorts).sort((a, b) => Number(b) - Number(a)),
    [cohorts],
  );
  const activeDraft = cohorts[selectedCohort];

  function updateActive<K extends keyof CohortDraft>(field: K, value: CohortDraft[K]) {
    setCohorts((prev) => {
      const current = prev[selectedCohort];
      if (!current) return prev;
      return {
        ...prev,
        [selectedCohort]: { ...current, [field]: value },
      };
    });
  }

  const scorePreview = useMemo(() => {
    if (!activeDraft) return null;
    const att = Number(activeDraft.attendance_base_score) || 0;
    const green = Number(activeDraft.green_mileage_max_score) || 0;
    const vol =
      activeDraft.volunteer_mode === "SPLIT"
        ? (Number(activeDraft.volunteer_inschool_max_hours) || 0) *
            (Number(activeDraft.volunteer_inschool_rate_per_hour) || 0) +
          (Number(activeDraft.volunteer_outschool_max_hours) || 0) *
            (Number(activeDraft.volunteer_outschool_rate_per_hour) || 0)
        : (Number(activeDraft.volunteer_combined_max_hours) || 0) *
          (Number(activeDraft.volunteer_combined_rate_per_hour) || 0);
    const blood =
      activeDraft.blood_donation_mode === "SEPARATE"
        ? (Number(activeDraft.blood_donation_points_per_visit) || 0) *
          (Number(activeDraft.blood_donation_max_count) || 0)
        : 0;
    const round1 = (n: number) => Math.round(n * 100) / 100;
    return {
      att: round1(att),
      vol: round1(vol),
      blood: round1(blood),
      green: round1(green),
      total: round1(att + vol + blood + green),
    };
  }, [activeDraft]);

  function retry() {
    setError(null);
    setLoadState("loading");
    void load();
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting || loadState !== "ready") return;
    setError(null);

    const g1 = Number(grade1Hours);
    const g2 = Number(grade2Hours);
    const g3 = Number(grade3Hours);
    const w = Number(weekdayMax);
    const wr = Number(weekdayReasonMax);
    const h = Number(holidayMax);
    const a = Number(assistantMax);

    const isValidGoal = (val: number) =>
      Number.isFinite(val) && val >= 0.5 && val <= 999.5 && Math.round(val * 2) === val * 2;
    if (!isValidGoal(g1) || !isValidGoal(g2) || !isValidGoal(g3)) {
      setError("학년별 목표 시간은 0.5시간 단위로 0.5~999.5시간 사이로 입력해 주세요.");
      return;
    }
    if (!Number.isFinite(w) || w <= 0 || w > 2) {
      setError("평일 기본 상한은 0.5시간 이상 2시간 이하로 입력해 주세요.");
      return;
    }
    if (!Number.isFinite(wr) || wr < w || wr > 8) {
      setError("평일 사유 제출 상한은 평일 기본 상한 이상, 최대 8시간 이하로 입력해 주세요.");
      return;
    }
    if (!Number.isFinite(h) || h < w || h > 8) {
      setError("휴일 상한은 평일 기본 상한 이상, 최대 8시간 이하로 입력해 주세요.");
      return;
    }
    if (!Number.isFinite(a) || a <= 0 || a > 20) {
      setError("교내 도우미 학기당 상한은 0.5시간 이상 20시간 이하로 입력해 주세요.");
      return;
    }

    const parsedCohorts: Record<string, CohortScoringPolicy> = {};
    for (const key of cohortKeys) {
      const parsed = fromDraft(cohorts[key]);
      if (!parsed) {
        setError(`${key}년 입학 배점 설정에 올바른 0 이상의 숫자를 입력해 주세요.`);
        setSelectedCohort(key);
        return;
      }
      parsedCohorts[key] = parsed;
    }

    const currentYearPolicy = parsedCohorts[String(year)];
    setIsSubmitting(true);
    try {
      await volunteerApi.updateCriteria({
        year,
        total_target_hours: g3,
        grade_1_target_hours: g1,
        grade_2_target_hours: g2,
        grade_3_target_hours: g3,
        weekday_max_hours: w,
        weekday_reason_max_hours: wr,
        holiday_max_hours: h,
        semester_assistant_max_hours: a,
        attendance_base_score: currentYearPolicy?.attendance_base_score,
        attendance_absence_penalty: currentYearPolicy?.attendance_absence_penalty,
        attendance_minor_penalty: currentYearPolicy?.attendance_minor_penalty,
        volunteer_cert_max_hours: currentYearPolicy?.volunteer_combined_max_hours,
        volunteer_rate_per_hour: currentYearPolicy?.volunteer_combined_rate_per_hour,
        cohort_scoring_policies: parsedCohorts,
      });
      notifyDataChanged("volunteer");
      data.onSaved?.();
      close();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "봉사시간 기준 저장 중 오류가 발생했습니다.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="vol-criteria-title"
      describedBy="vol-criteria-desc"
      busy={isSubmitting}
      className="max-w-[680px]"
    >
      <DialogHeader
        titleId="vol-criteria-title"
        title="봉사시간 · 입학년도별 배점 기준"
        descriptionId="vol-criteria-desc"
        description={`${year}학년도 졸업 목표 시간, 인정 상한, 입학년도별 인성/직업의식 배점 규칙을 설정합니다`}
      />
      <form
        aria-busy={isSubmitting}
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-gutter-md"
      >
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
          >
            <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
            <span className="flex-1 min-w-0 break-words">{error}</span>
            {loadState === "failed" ? (
              <Button variant="secondary" size="compact" onClick={retry} className="shrink-0">
                다시 시도
              </Button>
            ) : null}
          </div>
        ) : null}
        {loadState === "loading" ? (
          <p className="py-gutter-lg text-center font-body text-body-sm text-on-surface-variant">
            저장된 기준을 불러오는 중...
          </p>
        ) : null}
        {loadState === "ready" ? (
          <fieldset disabled={isSubmitting} className="contents">
            <fieldset className="flex flex-col gap-gutter-sm">
              <legend className="font-label text-label-md text-on-surface mb-1">
                학년별 목표·만점 봉사시간 (0.5시간 단위)
              </legend>
              <div className="grid grid-cols-3 gap-gutter-sm">
                {[
                  { id: "vol-goal-1", label: "1학년", value: grade1Hours, onChange: setGrade1Hours },
                  { id: "vol-goal-2", label: "2학년", value: grade2Hours, onChange: setGrade2Hours },
                  { id: "vol-goal-3", label: "3학년", value: grade3Hours, onChange: setGrade3Hours },
                ].map((field) => (
                  <div key={field.id} className="flex flex-col gap-gutter-xs">
                    <label
                      htmlFor={field.id}
                      className="font-label text-label-md text-on-surface-variant"
                    >
                      {field.label}
                    </label>
                    <input
                      id={field.id}
                      type="number"
                      step="0.5"
                      min="0.5"
                      max="999.5"
                      value={field.value}
                      onChange={(event) => field.onChange(event.target.value)}
                      className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                ))}
              </div>
            </fieldset>
            <fieldset className="flex flex-col gap-gutter-sm">
              <legend className="font-label text-label-md text-on-surface mb-1">인정 상한 (시간)</legend>
              <div className="grid grid-cols-2 gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="cap-weekday"
                    className="font-label text-label-md text-on-surface-variant"
                  >
                    평일 기본 (최대 2시간)
                  </label>
                  <input
                    id="cap-weekday"
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="2"
                    value={weekdayMax}
                    onChange={(event) => setWeekdayMax(event.target.value)}
                    className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="cap-weekday-reason"
                    className="font-label text-label-md text-on-surface-variant"
                  >
                    평일 사유 제출 (최대 8시간)
                  </label>
                  <input
                    id="cap-weekday-reason"
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="8"
                    value={weekdayReasonMax}
                    onChange={(event) => setWeekdayReasonMax(event.target.value)}
                    className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="cap-holiday"
                    className="font-label text-label-md text-on-surface-variant"
                  >
                    휴일 (최대 8시간)
                  </label>
                  <input
                    id="cap-holiday"
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="8"
                    value={holidayMax}
                    onChange={(event) => setHolidayMax(event.target.value)}
                    className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="cap-helper"
                    className="font-label text-label-md text-on-surface-variant"
                  >
                    교내 도우미 학기당 (최대 20시간)
                  </label>
                  <input
                    id="cap-helper"
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="20"
                    value={assistantMax}
                    onChange={(event) => setAssistantMax(event.target.value)}
                    className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>
            </fieldset>

            {activeDraft ? (
              <fieldset className="flex flex-col gap-gutter-sm rounded-lg border border-outline-variant/50 bg-surface-container-low/40 p-gutter-md">
                <legend className="px-1 font-label text-label-md text-on-surface">
                  입학년도별 인성/직업의식 배점 기준
                </legend>
                <div className="flex flex-wrap gap-gutter-xs" role="tablist" aria-label="입학년도 선택">
                  {cohortKeys.map((key) => {
                    const isSelected = key === selectedCohort;
                    return (
                      <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => setSelectedCohort(key)}
                        className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-sm transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-primary text-on-primary"
                            : "bg-surface-container-lowest text-on-surface-variant border border-outline-variant/60 hover:bg-surface-container"
                        }`}
                      >
                        {cohortLabel(Number(key), year)}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-3 gap-gutter-sm pt-1">
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="att-base" className="font-label text-label-sm text-on-surface-variant">
                      출결 기본 점수
                    </label>
                    <input
                      id="att-base"
                      type="number"
                      step="0.5"
                      min="0"
                      max="100"
                      value={activeDraft.attendance_base_score}
                      onChange={(event) => updateActive("attendance_base_score", event.target.value)}
                      className="w-full min-h-10 px-gutter-sm py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-sm text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="att-abs" className="font-label text-label-sm text-on-surface-variant">
                      미인정 결석 감점
                    </label>
                    <input
                      id="att-abs"
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      value={activeDraft.attendance_absence_penalty}
                      onChange={(event) => updateActive("attendance_absence_penalty", event.target.value)}
                      className="w-full min-h-10 px-gutter-sm py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-sm text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="att-min" className="font-label text-label-sm text-on-surface-variant">
                      지각·조퇴·결과 감점
                    </label>
                    <input
                      id="att-min"
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      value={activeDraft.attendance_minor_penalty}
                      onChange={(event) => updateActive("attendance_minor_penalty", event.target.value)}
                      className="w-full min-h-10 px-gutter-sm py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-sm text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-gutter-xs pt-1">
                  <span className="font-label text-label-sm text-on-surface-variant">봉사활동 산정 방식</span>
                  <div className="grid grid-cols-2 gap-gutter-xs">
                    <button
                      type="button"
                      onClick={() => updateActive("volunteer_mode", "COMBINED")}
                      className={`min-h-10 px-gutter-sm rounded-md font-label text-label-sm border transition-colors cursor-pointer ${
                        activeDraft.volunteer_mode === "COMBINED"
                          ? "bg-primary/10 border-primary text-primary"
                          : "bg-surface-container-lowest border-outline-variant/60 text-on-surface-variant"
                      }`}
                    >
                      교내+교외 통합
                    </button>
                    <button
                      type="button"
                      onClick={() => updateActive("volunteer_mode", "SPLIT")}
                      className={`min-h-10 px-gutter-sm rounded-md font-label text-label-sm border transition-colors cursor-pointer ${
                        activeDraft.volunteer_mode === "SPLIT"
                          ? "bg-primary/10 border-primary text-primary"
                          : "bg-surface-container-lowest border-outline-variant/60 text-on-surface-variant"
                      }`}
                    >
                      교내/교외 분리
                    </button>
                  </div>
                </div>

                {activeDraft.volunteer_mode === "COMBINED" ? (
                  <div className="grid grid-cols-2 gap-gutter-sm">
                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="vol-comb-cap" className="font-label text-label-sm text-on-surface-variant">
                        통합 최대 시간
                      </label>
                      <input
                        id="vol-comb-cap"
                        type="number"
                        step="1"
                        min="0"
                        max="999"
                        value={activeDraft.volunteer_combined_max_hours}
                        onChange={(event) => updateActive("volunteer_combined_max_hours", event.target.value)}
                        className="w-full min-h-10 px-gutter-sm py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-sm text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="vol-comb-rate" className="font-label text-label-sm text-on-surface-variant">
                        통합 시간당 배점
                      </label>
                      <input
                        id="vol-comb-rate"
                        type="number"
                        step="0.05"
                        min="0"
                        max="10"
                        value={activeDraft.volunteer_combined_rate_per_hour}
                        onChange={(event) => updateActive("volunteer_combined_rate_per_hour", event.target.value)}
                        className="w-full min-h-10 px-gutter-sm py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-sm text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="vol-in-cap" className="font-label text-label-sm text-on-surface-variant">
                        교내 최대 시간
                      </label>
                      <input
                        id="vol-in-cap"
                        type="number"
                        step="1"
                        min="0"
                        max="999"
                        value={activeDraft.volunteer_inschool_max_hours}
                        onChange={(event) => updateActive("volunteer_inschool_max_hours", event.target.value)}
                        className="w-full min-h-10 px-gutter-sm py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-sm text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="vol-in-rate" className="font-label text-label-sm text-on-surface-variant">
                        교내 시간당 배점
                      </label>
                      <input
                        id="vol-in-rate"
                        type="number"
                        step="0.05"
                        min="0"
                        max="10"
                        value={activeDraft.volunteer_inschool_rate_per_hour}
                        onChange={(event) => updateActive("volunteer_inschool_rate_per_hour", event.target.value)}
                        className="w-full min-h-10 px-gutter-sm py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-sm text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="vol-out-cap" className="font-label text-label-sm text-on-surface-variant">
                        교외 최대 시간
                      </label>
                      <input
                        id="vol-out-cap"
                        type="number"
                        step="1"
                        min="0"
                        max="999"
                        value={activeDraft.volunteer_outschool_max_hours}
                        onChange={(event) => updateActive("volunteer_outschool_max_hours", event.target.value)}
                        className="w-full min-h-10 px-gutter-sm py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-sm text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="vol-out-rate" className="font-label text-label-sm text-on-surface-variant">
                        교외 시간당 배점
                      </label>
                      <input
                        id="vol-out-rate"
                        type="number"
                        step="0.05"
                        min="0"
                        max="10"
                        value={activeDraft.volunteer_outschool_rate_per_hour}
                        onChange={(event) => updateActive("volunteer_outschool_rate_per_hour", event.target.value)}
                        className="w-full min-h-10 px-gutter-sm py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-sm text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-gutter-xs pt-1">
                  <span className="font-label text-label-sm text-on-surface-variant">헌혈 반영 방식</span>
                  <div className="grid grid-cols-2 gap-gutter-xs">
                    <button
                      type="button"
                      onClick={() => updateActive("blood_donation_mode", "COMBINED")}
                      className={`min-h-10 px-gutter-sm rounded-md font-label text-label-sm border transition-colors cursor-pointer ${
                        activeDraft.blood_donation_mode === "COMBINED"
                          ? "bg-primary/10 border-primary text-primary"
                          : "bg-surface-container-lowest border-outline-variant/60 text-on-surface-variant"
                      }`}
                    >
                      일반 봉사에 합산
                    </button>
                    <button
                      type="button"
                      onClick={() => updateActive("blood_donation_mode", "SEPARATE")}
                      className={`min-h-10 px-gutter-sm rounded-md font-label text-label-sm border transition-colors cursor-pointer ${
                        activeDraft.blood_donation_mode === "SEPARATE"
                          ? "bg-primary/10 border-primary text-primary"
                          : "bg-surface-container-lowest border-outline-variant/60 text-on-surface-variant"
                      }`}
                    >
                      헌혈 별도 가산
                    </button>
                  </div>
                </div>

                {activeDraft.blood_donation_mode === "SEPARATE" ? (
                  <div className="grid grid-cols-2 gap-gutter-sm">
                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="blood-pts" className="font-label text-label-sm text-on-surface-variant">
                        헌혈 회당 점수
                      </label>
                      <input
                        id="blood-pts"
                        type="number"
                        step="0.5"
                        min="0"
                        max="20"
                        value={activeDraft.blood_donation_points_per_visit}
                        onChange={(event) => updateActive("blood_donation_points_per_visit", event.target.value)}
                        className="w-full min-h-10 px-gutter-sm py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-sm text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="blood-max" className="font-label text-label-sm text-on-surface-variant">
                        헌혈 최대 인정 횟수
                      </label>
                      <input
                        id="blood-max"
                        type="number"
                        step="1"
                        min="0"
                        max="20"
                        value={activeDraft.blood_donation_max_count}
                        onChange={(event) => updateActive("blood_donation_max_count", event.target.value)}
                        className="w-full min-h-10 px-gutter-sm py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-sm text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                  </div>
                ) : null}

                <div className="grid grid-cols-2 gap-gutter-sm pt-1">
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="green-max" className="font-label text-label-sm text-on-surface-variant">
                      그린마일리지 만점
                    </label>
                    <input
                      id="green-max"
                      type="number"
                      step="0.5"
                      min="0"
                      max="100"
                      value={activeDraft.green_mileage_max_score}
                      onChange={(event) => updateActive("green_mileage_max_score", event.target.value)}
                      className="w-full min-h-10 px-gutter-sm py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-sm text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="green-full-merit" className="font-label text-label-sm text-on-surface-variant">
                      만점 상점 기준 (비우면 자동)
                    </label>
                    <input
                      id="green-full-merit"
                      type="number"
                      step="1"
                      min="0"
                      max="100"
                      placeholder="자동 (1·2학년 / 3학년)"
                      value={activeDraft.green_mileage_full_merit_points}
                      onChange={(event) => updateActive("green_mileage_full_merit_points", event.target.value)}
                      className="w-full min-h-10 px-gutter-sm py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>

                {scorePreview ? (
                  <p className="font-body text-body-sm text-on-surface-variant pt-1">
                    {cohortLabel(Number(selectedCohort), year)} 만점 합계:{" "}
                    <span className="font-semibold text-on-surface tabular-nums">
                      {scorePreview.total}점
                    </span>{" "}
                    (출결 {scorePreview.att} + 봉사 {scorePreview.vol}
                    {activeDraft.blood_donation_mode === "SEPARATE"
                      ? ` + 헌혈 ${scorePreview.blood}`
                      : ""}
                    {` + 그린마일리지 ${scorePreview.green}`})
                  </p>
                ) : null}
              </fieldset>
            ) : null}

            <div
              role="note"
              className="rounded-md bg-surface-container-low/80 border border-outline-variant/40 px-gutter-md py-gutter-sm flex items-start gap-gutter-sm"
            >
              <Icon name="info" className="text-[18px] text-on-surface-variant mt-0.5 shrink-0" />
              <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                헌혈 별도 가산을 선택하면 봉사활동명·활동내용에 &lsquo;헌혈&rsquo;이 포함된 실적은
                일반 봉사시간 점수에서 제외되어 중복 가산되지 않습니다. 징계(선도) 봉사는 모든
                산정에서 제외됩니다.
              </p>
            </div>
          </fieldset>
        ) : null}
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button
            variant="primary"
            size="md"
            pill
            type="submit"
            disabled={isSubmitting || loadState !== "ready"}
            className="gap-gutter-sm"
          >
            <Icon name="save" className="text-[18px]" />
            {isSubmitting ? "저장 중..." : "저장"}
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

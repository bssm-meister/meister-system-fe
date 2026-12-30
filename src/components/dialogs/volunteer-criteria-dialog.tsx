"use client";

import { useCallback, useEffect, useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ApiError, useAcademicYear, volunteerApi } from "@/lib/api";
import { notifyDataChanged } from "@/lib/data-events";
import { useLatestRequest } from "@/lib/hooks/use-latest-request";

export type VolunteerCriteriaDialogData = {
  onSaved?: () => void;
};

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
  const [attBase, setAttBase] = useState("10");
  const [attAbsencePen, setAttAbsencePen] = useState("1");
  const [attMinorPen, setAttMinorPen] = useState("0.2");
  const [volCertMax, setVolCertMax] = useState("80");
  const [volRate, setVolRate] = useState("0.3");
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
      setAttBase(String(view.attendance_base_score ?? 10));
      setAttAbsencePen(String(view.attendance_absence_penalty ?? 1));
      setAttMinorPen(String(view.attendance_minor_penalty ?? 0.2));
      setVolCertMax(String(view.volunteer_cert_max_hours ?? 80));
      setVolRate(String(view.volunteer_rate_per_hour ?? 0.3));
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
        attendance_base_score: Number(attBase),
        attendance_absence_penalty: Number(attAbsencePen),
        attendance_minor_penalty: Number(attMinorPen),
        volunteer_cert_max_hours: Number(volCertMax),
        volunteer_rate_per_hour: Number(volRate),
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
      className="max-w-[600px]"
    >
      <DialogHeader
        titleId="vol-criteria-title"
        title="봉사시간 기준"
        descriptionId="vol-criteria-desc"
        description={`${year}학년도 졸업 목표 시간과 하루·학기 인정 상한을 정합니다`}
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
            <fieldset className="flex flex-col gap-gutter-xs">
              <legend className="font-label text-label-md text-on-surface mb-1">
                출결 · 봉사 기본 배점 설정
              </legend>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-gutter-sm">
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
                    value={attBase}
                    onChange={(event) => setAttBase(event.target.value)}
                    className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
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
                    value={attAbsencePen}
                    onChange={(event) => setAttAbsencePen(event.target.value)}
                    className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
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
                    value={attMinorPen}
                    onChange={(event) => setAttMinorPen(event.target.value)}
                    className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="vol-cap" className="font-label text-label-sm text-on-surface-variant">
                    봉사 환산 상한(시간)
                  </label>
                  <input
                    id="vol-cap"
                    type="number"
                    step="1"
                    min="0"
                    max="999"
                    value={volCertMax}
                    onChange={(event) => setVolCertMax(event.target.value)}
                    className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="vol-rate" className="font-label text-label-sm text-on-surface-variant">
                    봉사 시간당 배점
                  </label>
                  <input
                    id="vol-rate"
                    type="number"
                    step="0.05"
                    min="0"
                    max="10"
                    value={volRate}
                    onChange={(event) => setVolRate(event.target.value)}
                    className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>
            </fieldset>
            <div
              role="note"
              className="rounded-md bg-surface-container-low/80 border border-outline-variant/40 px-gutter-md py-gutter-sm flex items-start gap-gutter-sm"
            >
              <Icon name="info" className="text-[18px] text-on-surface-variant mt-0.5 shrink-0" />
              <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                시간→점수 환산은 인성·직업의식 영역의 시간 누적 평가 항목에서 정하며, 징계(선도)
                봉사는 졸업 목표 시간 산정에서 제외됩니다.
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

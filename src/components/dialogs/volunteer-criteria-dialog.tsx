"use client";

import { useEffect, useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ApiError, useAcademicYear, volunteerApi } from "@/lib/api";

export type VolunteerCriteriaDialogData = {
  onSaved?: () => void;
};

export default function VolunteerCriteriaDialog() {
  const { close } = useDialog();
  const { year } = useAcademicYear();
  const data = useDialogData<VolunteerCriteriaDialogData>({});

  const [goalHours, setGoalHours] = useState("85");
  const [weekdayMax, setWeekdayMax] = useState("2");
  const [weekdayReasonMax, setWeekdayReasonMax] = useState("8");
  const [holidayMax, setHolidayMax] = useState("8");
  const [assistantMax, setAssistantMax] = useState("20");
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      try {
        const view = await volunteerApi.getCriteria({ year: year || undefined });
        if (cancelled) return;
        setGoalHours(String(view.graduation_goal_hours));
        setWeekdayMax(String(view.weekday_daily_cap_hours));
        setWeekdayReasonMax(String(view.weekday_max_special_cap_hours));
        setHolidayMax(String(view.holiday_daily_cap_hours));
        setAssistantMax(String(view.assistant_semester_cap_hours));
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError ? err.message : "봉사시간 기준을 불러오지 못했습니다.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [year]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    setError(null);

    const g = Number(goalHours);
    const w = Number(weekdayMax);
    const wr = Number(weekdayReasonMax);
    const h = Number(holidayMax);
    const a = Number(assistantMax);

    if (!Number.isFinite(g) || g < 0.5 || g > 999.5 || Math.round(g * 2) !== g * 2) {
      setError("졸업 목표 시간은 0.5시간 단위로 0.5~999.5시간 사이로 입력해 주세요.");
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
        total_target_hours: g,
        weekday_max_hours: w,
        weekday_reason_max_hours: wr,
        holiday_max_hours: h,
        semester_assistant_max_hours: a,
      });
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
      className="max-w-[600px]"
    >
      <DialogHeader
        titleId="vol-criteria-title"
        title="봉사시간 기준"
        descriptionId="vol-criteria-desc"
        description={`${year}학년도 졸업 누적 목표 및 유형별 인정 상한을 설정합니다`}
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
            <span className="min-w-0 break-words">{error}</span>
          </div>
        ) : null}
        <fieldset disabled={isSubmitting || loading} className="contents">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="vol-goal" className="font-label text-label-md text-on-surface">
              3년 누적 졸업 목표 시간 (0.5시간 단위)
            </label>
            <input
              id="vol-goal"
              type="number"
              step="0.5"
              min="0.5"
              max="999.5"
              value={goalHours}
              onChange={(event) => setGoalHours(event.target.value)}
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <fieldset className="flex flex-col gap-gutter-sm">
            <legend className="font-label text-label-md text-on-surface mb-1">인정 상한 (시간)</legend>
            <div className="grid grid-cols-2 gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="cap-weekday"
                  className="font-label text-label-md text-on-surface-variant"
                >
                  평일 기본 (최대 2h)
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
                  평일 사유 제출 (최대 8h)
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
                  휴일 (최대 8h)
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
                  교내 도우미 학기당 (최대 20h)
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
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog disabled={isSubmitting}>
            취소
          </Button>
          <Button
            variant="primary"
            size="md"
            pill
            type="submit"
            disabled={isSubmitting || loading}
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

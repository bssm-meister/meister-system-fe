"use client";

import { useEffect, useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  ApiError,
  normalizeDate,
  teacherApi,
  todayKstIso,
  useAcademicYear,
  volunteerApi,
} from "@/lib/api";

type StudentOption = {
  student_id: number;
  name: string;
  grade?: number;
  class_no?: number;
  number?: number;
};

export type VolunteerDisciplineDialogData = {
  studentIds?: number[];
  students?: StudentOption[];
  onSaved?: () => void;
};

const MAX_DAILY_HOURS = 8;

function formatStudentCode(student: StudentOption): string {
  if (student.grade && student.class_no && student.number) {
    return `${student.grade}${student.class_no}${String(student.number).padStart(2, "0")}`;
  }
  return `#${student.student_id}`;
}

export default function VolunteerDisciplineDialog() {
  const { close } = useDialog();
  const { year } = useAcademicYear();
  const data = useDialogData<VolunteerDisciplineDialogData>({});

  const [students, setStudents] = useState<StudentOption[]>(data.students ?? []);
  const [selectedIds, setSelectedIds] = useState<number[]>(data.studentIds ?? []);
  const [activityDate, setActivityDate] = useState(todayKstIso());
  const [volunteerHours, setVolunteerHours] = useState("2");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (data.students?.length) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const res = await teacherApi.students({ year: year || undefined, size: 100 });
        if (!cancelled && Array.isArray(res.data)) {
          setStudents(res.data as StudentOption[]);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError ? err.message : "학급 학생 목록을 불러오지 못했습니다.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [year, data.students]);

  const selectedStudents = students.filter((s) => selectedIds.includes(s.student_id));
  const unselectedStudents = students.filter((s) => !selectedIds.includes(s.student_id));

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    setError(null);

    if (selectedIds.length === 0) {
      setError("대상 학생을 1명 이상 선택해 주세요.");
      return;
    }
    const isoDate = normalizeDate(activityDate);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
      setError("활동일을 YYYY-MM-DD 형식으로 입력해 주세요.");
      return;
    }
    const hours = Number(volunteerHours);
    if (!Number.isFinite(hours) || hours <= 0 || Math.round(hours * 2) !== hours * 2) {
      setError("징계 봉사 시간은 0.5시간 단위의 양수로 입력해 주세요.");
      return;
    }
    if (hours > MAX_DAILY_HOURS) {
      setError(`징계 이수 시간은 일일 ${MAX_DAILY_HOURS}시간 이하여야 합니다.`);
      return;
    }
    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      setError("징계 사유를 입력해 주세요.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (selectedIds.length > 1) {
        // BE-4b: 다중 학생 일괄 징계 봉사 등록
        await volunteerApi.penaltyOffsetBatch({
          student_ids: selectedIds,
          volunteer_hours: hours,
          activity_date: isoDate,
          reason: trimmedReason,
        });
      } else {
        await volunteerApi.penaltyOffset({
          student_id: selectedIds[0],
          volunteer_hours: hours,
          activity_date: isoDate,
          reason: trimmedReason,
        });
      }
      data.onSaved?.();
      close();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "징계 봉사 등록 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame labelledBy="vol-disc-title" describedBy="vol-disc-desc" className="max-w-[560px]">
      <DialogHeader
        titleId="vol-disc-title"
        title="징계 봉사 등록"
        descriptionId="vol-disc-desc"
        description="교내 선도위원회 처분에 따른 징계 봉사 시간을 기록합니다."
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
          <SegmentedControl
            label="봉사 유형"
            defaultIndex={1}
            items={[
              { label: "일반 봉사 부여", dialog: "volunteer-grant" },
              { label: "징계(선도) 봉사 등록" },
            ]}
          />
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">대상 학생</span>
            <div className="flex flex-wrap items-center gap-gutter-xs">
              {selectedStudents.map((student) => (
                <span
                  key={student.student_id}
                  className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-primary-soft text-primary border border-primary/40 font-label tabular-nums whitespace-nowrap"
                >
                  <Icon name="check" className="text-[16px]" />
                  <span className="font-label text-label-md">
                    {student.name} {formatStudentCode(student)}
                  </span>
                  <button
                    type="button"
                    aria-label={`${student.name} 선택 해제`}
                    onClick={() =>
                      setSelectedIds((prev) => prev.filter((id) => id !== student.student_id))
                    }
                    className="inline-flex items-center justify-center opacity-80 hover:opacity-100"
                  >
                    <Icon name="close" className="text-[14px]" />
                  </button>
                </span>
              ))}
              {unselectedStudents.length > 0 ? (
                <select
                  aria-label="학급에서 학생 선택"
                  value=""
                  onChange={(event) => {
                    const nextId = Number(event.target.value);
                    if (Number.isInteger(nextId) && nextId > 0) {
                      setSelectedIds((prev) => (prev.includes(nextId) ? prev : [...prev, nextId]));
                    }
                  }}
                  className="min-h-8 px-gutter-sm rounded-full border border-outline-variant/60 bg-surface-container-lowest font-label text-label-md text-on-surface"
                >
                  <option value="">+ 학급에서 선택</option>
                  {unselectedStudents.map((student) => (
                    <option key={student.student_id} value={student.student_id}>
                      {student.name} {formatStudentCode(student)}
                    </option>
                  ))}
                </select>
              ) : null}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="disc-date" className="font-label text-label-md text-on-surface">
                활동일 (YYYY-MM-DD)
              </label>
              <input
                id="disc-date"
                type="text"
                required
                placeholder="YYYY-MM-DD"
                value={activityDate}
                onChange={(event) => setActivityDate(event.target.value)}
                onBlur={() => setActivityDate((current) => normalizeDate(current))}
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="disc-hours" className="font-label text-label-md text-on-surface">
                봉사 시간 (일일 최대 {MAX_DAILY_HOURS}h)
              </label>
              <input
                id="disc-hours"
                type="number"
                step="0.5"
                min="0.5"
                max={MAX_DAILY_HOURS}
                required
                value={volunteerHours}
                onChange={(event) => setVolunteerHours(event.target.value)}
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="disc-reason" className="font-label text-label-md text-on-surface">
              사유 (필수)
            </label>
            <input
              id="disc-reason"
              type="text"
              required
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="예: 기숙사 생활규정 위반(무단 외출) 선도 처분"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div
            role="alert"
            className="rounded-md bg-error-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm"
          >
            <p className="font-body text-body-sm text-on-error-container text-pretty tabular-nums">
              졸업 85시간 실적과 생활기록부 봉사 실적에서 완전히 빠집니다.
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
            disabled={isSubmitting || loading || selectedIds.length === 0}
            className="gap-gutter-sm"
          >
            <Icon name="gavel" className="text-[18px]" />
            {isSubmitting
              ? "등록 중..."
              : selectedIds.length > 1
                ? `${selectedIds.length}명 징계 봉사 일괄 등록`
                : "징계 봉사 등록"}
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

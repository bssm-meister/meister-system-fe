"use client";

import { useEffect, useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { RadioCard } from "@/components/ui/radio-card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  ApiError,
  normalizeDate,
  teacherApi,
  todayKstIso,
  useAcademicYear,
  volunteerApi,
} from "@/lib/api";
import type {
  AssistantType,
  VolunteerCategory,
  VolunteerLocationType,
} from "@/lib/api/endpoints/volunteer";

type StudentOption = {
  student_id: number;
  name: string;
  grade?: number;
  class_no?: number;
  number?: number;
};

export type VolunteerGrantDialogData = {
  studentIds?: number[];
  students?: StudentOption[];
  onSaved?: () => void;
};

const ASSISTANT_LABELS: Record<AssistantType, string> = {
  MEAL: "급식 도우미",
  BROADCAST: "방송 도우미",
  LIBRARY: "도서 도우미",
  ENV: "환경 도우미",
};

function formatStudentCode(student: StudentOption): string {
  if (student.grade && student.class_no && student.number) {
    return `${student.grade}${student.class_no}${String(student.number).padStart(2, "0")}`;
  }
  return `#${student.student_id}`;
}

export default function VolunteerGrantDialog() {
  const { close } = useDialog();
  const { year } = useAcademicYear();
  const data = useDialogData<VolunteerGrantDialogData>({});

  const [students, setStudents] = useState<StudentOption[]>(data.students ?? []);
  const [selectedIds, setSelectedIds] = useState<number[]>(data.studentIds ?? []);
  const [locationType, setLocationType] = useState<VolunteerLocationType>("INSCHOOL");
  const [category, setCategory] = useState<VolunteerCategory>("GENERAL");
  const [assistantType, setAssistantType] = useState<AssistantType>("LIBRARY");
  const [title, setTitle] = useState("");
  const [organization, setOrganization] = useState("본교");
  const [activityDate, setActivityDate] = useState(todayKstIso());
  const [approvedHours, setApprovedHours] = useState("2");
  const [activityContent, setActivityContent] = useState("");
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

  function handleLocationChange(next: VolunteerLocationType) {
    setLocationType(next);
    // BE-4c: ASSISTANT는 INSCHOOL에서만 허용
    if (next === "OUTSCHOOL" && category === "ASSISTANT") {
      setCategory("GENERAL");
    }
  }

  function handleCategoryChange(next: VolunteerCategory) {
    setCategory(next);
    if (next === "ASSISTANT") {
      setLocationType("INSCHOOL");
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    setError(null);

    if (selectedIds.length === 0) {
      setError("대상 학생을 1명 이상 선택해 주세요.");
      return;
    }
    const trimmedTitle = title.trim();
    const trimmedOrg = organization.trim();
    const trimmedContent = activityContent.trim();
    const isoDate = normalizeDate(activityDate);
    const hours = Number(approvedHours);

    if (!trimmedTitle || !trimmedOrg || !trimmedContent) {
      setError("활동명, 기관, 활동 내용을 모두 입력해 주세요.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
      setError("활동일을 YYYY-MM-DD 형식으로 입력해 주세요.");
      return;
    }
    if (!Number.isFinite(hours) || hours <= 0 || Math.round(hours * 2) !== hours * 2) {
      setError("부여 시간은 0.5시간 단위의 양수로 입력해 주세요.");
      return;
    }
    if (category === "ASSISTANT" && locationType !== "INSCHOOL") {
      setError("도우미 활동은 교내 봉사만 가능합니다.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payloadBase = {
        title: trimmedTitle,
        location_type: locationType,
        category,
        assistant_type: category === "ASSISTANT" ? assistantType : null,
        organization: trimmedOrg,
        activity_date: isoDate,
        approved_hours: hours,
        activity_content: trimmedContent,
      };
      if (selectedIds.length > 1) {
        await volunteerApi.batchGrantRecords({
          student_ids: selectedIds,
          ...payloadBase,
        });
      } else {
        await volunteerApi.grantRecord({
          student_id: selectedIds[0],
          ...payloadBase,
        });
      }
      data.onSaved?.();
      close();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "봉사시간 부여 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="vol-grant-title"
      describedBy="vol-grant-desc"
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="vol-grant-title"
        title="봉사시간 부여"
        descriptionId="vol-grant-desc"
        description="선택한 학생에게 봉사시간을 즉시 승인 등록합니다."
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
            items={[
              { label: "일반 봉사 부여" },
              { label: "징계(선도) 봉사 등록", dialog: "volunteer-discipline" },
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
          <div className="grid grid-cols-2 gap-gutter-sm">
            <RadioCard
              name="vol-location"
              value="INSCHOOL"
              label="교내"
              checked={locationType === "INSCHOOL"}
              onChange={() => handleLocationChange("INSCHOOL")}
            />
            <RadioCard
              name="vol-location"
              value="OUTSCHOOL"
              label="교외"
              checked={locationType === "OUTSCHOOL"}
              disabled={category === "ASSISTANT"}
              onChange={() => handleLocationChange("OUTSCHOOL")}
            />
          </div>
          <div className="grid grid-cols-2 gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="vol-grant-category" className="font-label text-label-md text-on-surface">
                활동 구분
              </label>
              <select
                id="vol-grant-category"
                value={category}
                onChange={(event) =>
                  handleCategoryChange(event.target.value as VolunteerCategory)
                }
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              >
                <option value="GENERAL">일반 봉사</option>
                <option value="ASSISTANT" disabled={locationType === "OUTSCHOOL"}>
                  교내 도우미 (교내 전용)
                </option>
              </select>
            </div>
            {category === "ASSISTANT" ? (
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="vol-grant-assistant"
                  className="font-label text-label-md text-on-surface"
                >
                  도우미 구분
                </label>
                <select
                  id="vol-grant-assistant"
                  value={assistantType}
                  onChange={(event) => setAssistantType(event.target.value as AssistantType)}
                  className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                >
                  {(Object.keys(ASSISTANT_LABELS) as AssistantType[]).map((key) => (
                    <option key={key} value={key}>
                      {ASSISTANT_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="vol-activity" className="font-label text-label-md text-on-surface">
              활동명 (필수)
            </label>
            <input
              id="vol-activity"
              type="text"
              required
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="예: 학교 축제 운영 지원"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-gutter-sm max-md:*:first:col-span-2">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="vol-org" className="font-label text-label-md text-on-surface">
                기관
              </label>
              <input
                id="vol-org"
                name="vol-org"
                type="text"
                required
                value={organization}
                onChange={(event) => setOrganization(event.target.value)}
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="vol-date" className="font-label text-label-md text-on-surface">
                활동일
              </label>
              <input
                id="vol-date"
                name="vol-date"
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
              <label htmlFor="vol-hours" className="font-label text-label-md text-on-surface">
                부여 시간
              </label>
              <input
                id="vol-hours"
                name="vol-hours"
                type="number"
                step="0.5"
                min="0.5"
                max="999.5"
                required
                value={approvedHours}
                onChange={(event) => setApprovedHours(event.target.value)}
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="vol-grant-content" className="font-label text-label-md text-on-surface">
              활동 내용 (필수)
            </label>
            <textarea
              id="vol-grant-content"
              required
              rows={2}
              value={activityContent}
              onChange={(event) => setActivityContent(event.target.value)}
              placeholder="예: 교내 행사 안내 및 장비 정리 지원"
              className="w-full px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
            />
          </div>
          <div
            role="note"
            className="rounded-md bg-surface-container-low/80 border border-outline-variant/40 px-gutter-md py-gutter-sm flex items-start gap-gutter-sm"
          >
            <Icon name="info" className="text-[18px] text-on-surface-variant mt-0.5 shrink-0" />
            <p className="font-body text-body-sm text-on-surface-variant text-pretty tabular-nums">
              도우미 활동은 교내 봉사만 가능합니다 · 징계(선도) 봉사는 위 탭에서 등록 (85시간 미산입)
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
            <Icon name="check_circle" className="text-[18px]" />
            <span className="font-label text-label-lg tabular-nums">
              {isSubmitting
                ? "등록 중..."
                : `${selectedIds.length}명에게 즉시 승인 등록`}
            </span>
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

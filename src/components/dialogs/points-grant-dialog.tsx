"use client";

import { useEffect, useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import {
  ApiError,
  apiGet,
  normalizeDate,
  pointsApi,
  teacherApi,
  todayKstIso,
  useAcademicYear,
} from "@/lib/api";
import type { RuleView } from "@/lib/api/endpoints/points";

type StudentOption = {
  student_id: number;
  name: string;
  grade?: number;
  class_no?: number;
  number?: number;
};

export type PointsGrantDialogData = {
  studentIds?: number[];
  students?: StudentOption[];
  onSaved?: () => void;
};

function formatStudentCode(student: StudentOption): string {
  if (student.grade && student.class_no && student.number) {
    return `${student.grade}${student.class_no}${String(student.number).padStart(2, "0")}`;
  }
  return `#${student.student_id}`;
}

export default function PointsGrantDialog() {
  const { close } = useDialog();
  const { year } = useAcademicYear();
  const data = useDialogData<PointsGrantDialogData>({});

  const [students, setStudents] = useState<StudentOption[]>(data.students ?? []);
  const [selectedIds, setSelectedIds] = useState<number[]>(data.studentIds ?? []);
  const [rules, setRules] = useState<RuleView[]>([]);
  const [ruleCode, setRuleCode] = useState("");
  const [occurredAt, setOccurredAt] = useState(todayKstIso());
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      try {
        const [ruleRes, studentRes] = await Promise.all([
          apiGet<RuleView[]>("/merit/rules", { year: year || undefined, is_active: true }),
          data.students?.length
            ? Promise.resolve(null)
            : teacherApi.students({ year: year || undefined, size: 100 }),
        ]);
        if (cancelled) return;
        const activeRules = Array.isArray(ruleRes) ? ruleRes : [];
        setRules(activeRules);
        setRuleCode((prev) => prev || activeRules[0]?.code || "");
        if (studentRes && Array.isArray(studentRes.data)) {
          setStudents(studentRes.data as StudentOption[]);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : "생활규정 또는 학생 목록을 불러오지 못했습니다.",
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

  const selectedRule = rules.find((r) => r.code === ruleCode) ?? null;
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
    if (!ruleCode) {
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
        rule_code: ruleCode,
        reason: trimmedReason,
        occurred_at: isoDate,
        related_area: selectedRule?.related_area ?? null,
      };
      if (selectedIds.length > 1) {
        await pointsApi.createBatch({
          student_ids: selectedIds,
          ...payloadBase,
        });
      } else {
        await pointsApi.create({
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
          : "상벌점 부여 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="points-grant-title"
      describedBy="points-grant-desc"
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="points-grant-title"
        title="생활규정 기반 상벌점 부여"
        descriptionId="points-grant-desc"
        description="생활규정 항목을 선택하면 구분과 배점이 자동으로 채워집니다"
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
            <span className="font-label text-label-md text-on-surface">대상 학생</span>
            <div className="flex flex-wrap items-center gap-gutter-xs">
              {selectedStudents.map((student) => (
                <span
                  key={student.student_id}
                  className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-primary-soft text-primary border border-primary/40 font-label tabular-nums whitespace-nowrap"
                >
                  <Icon name="person" className="text-[16px]" />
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
                  aria-label="대상 학생 추가"
                  value=""
                  onChange={(event) => {
                    const nextId = Number(event.target.value);
                    if (Number.isInteger(nextId) && nextId > 0) {
                      setSelectedIds((prev) => (prev.includes(nextId) ? prev : [...prev, nextId]));
                    }
                  }}
                  className="min-h-8 px-gutter-sm rounded-full border border-outline-variant/60 bg-surface-container-lowest font-label text-label-md text-on-surface"
                >
                  <option value="">+ 학생 추가</option>
                  {unselectedStudents.map((student) => (
                    <option key={student.student_id} value={student.student_id}>
                      {student.name} {formatStudentCode(student)}
                    </option>
                  ))}
                </select>
              ) : null}
            </div>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="points-rule" className="font-label text-label-md text-on-surface">
              생활규정
            </label>
            <select
              id="points-rule"
              required
              value={ruleCode}
              onChange={(event) => setRuleCode(event.target.value)}
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            >
              {rules.length === 0 ? (
                <option value="">{loading ? "불러오는 중..." : "등록된 생활규정 없음"}</option>
              ) : null}
              {rules.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.related_area ? `${r.related_area} · ` : ""}
                  {r.name} ({r.code})
                </option>
              ))}
            </select>
          </div>
          {selectedRule ? (
            <div className="rounded-md bg-surface-container-lowest border border-outline-variant/40 px-gutter-md py-gutter-sm grid grid-cols-2 gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-md text-on-surface-variant">구분</span>
                <Badge
                  tone={selectedRule.type === "MERIT" ? "primary" : "error"}
                  className="whitespace-nowrap"
                >
                  {selectedRule.type === "MERIT" ? "상점" : "벌점"}
                </Badge>
              </div>
              <div className="flex items-center justify-between gap-gutter-sm border-l border-outline-variant/40 pl-gutter-md">
                <span className="font-label text-label-md text-on-surface-variant">점수</span>
                <span
                  className={
                    selectedRule.type === "MERIT"
                      ? "font-title text-title-md text-primary tabular-nums"
                      : "font-title text-title-md text-error tabular-nums"
                  }
                >
                  {selectedRule.type === "MERIT"
                    ? `+${Math.abs(selectedRule.points)}`
                    : `−${Math.abs(selectedRule.points)}`}
                </span>
              </div>
            </div>
          ) : null}
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="points-date" className="font-label text-label-md text-on-surface">
              발생일 (필수)
            </label>
            <input
              id="points-date"
              name="occurred_at"
              type="text"
              required
              placeholder="YYYY-MM-DD"
              value={occurredAt}
              onChange={(event) => setOccurredAt(event.target.value)}
              onBlur={() => setOccurredAt((current) => normalizeDate(current))}
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between">
              <label htmlFor="points-reason" className="font-label text-label-md text-on-surface">
                부여 사유 (필수)
              </label>
              <span className="font-label text-label-sm text-error">필수 입력</span>
            </div>
            <input
              id="points-reason"
              name="reason"
              type="text"
              required
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="예: 21:30 기숙사 인원 점검 미참석"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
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
            disabled={isSubmitting || loading || selectedIds.length === 0 || !ruleCode}
            className="gap-gutter-sm"
          >
            <Icon name="check_circle" className="text-[18px]" />
            {isSubmitting
              ? "부여 중..."
              : selectedIds.length > 1
                ? `${selectedIds.length}명 일괄 부여`
                : "부여"}
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

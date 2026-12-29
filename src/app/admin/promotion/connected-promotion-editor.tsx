"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ErrorNotice } from "@/components/ui/error-notice";
import { Icon } from "@/components/ui/icon";
import { ApiError } from "@/lib/api";
import {
  applyDefaultPromotions,
  applyThirdGradeGraduation,
  deriveConnectedAction,
  promotionsApi,
  toConnectedDraftRows,
  validateAndBuildConnectedEntries,
  type ConnectedAssignmentAction,
  type ConnectedAssignmentsResult,
  type ConnectedDraftRow,
  type SourceRosterStudent,
} from "@/lib/api/endpoints/promotions";
import { cn } from "@/lib/cn";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";

type ConnectedPromotionEditorProps = {
  sourceYear: number;
  targetYear: number;
  disabled?: boolean;
  onSubmitted: (result: ConnectedAssignmentsResult) => Promise<void> | void;
};

const ACTION_LABELS: Record<ConnectedAssignmentAction, string> = {
  PROMOTE: "진급",
  RETAIN: "유급",
  GRADUATE: "졸업",
  LEAVE: "휴학",
  TRANSFER_OUT: "전출",
  DROP_OUT: "자퇴",
};

const ACTION_TONES: Record<ConnectedAssignmentAction, "success" | "error" | "serenity" | "warning"> =
  {
    PROMOTE: "success",
    RETAIN: "error",
    GRADUATE: "serenity",
    LEAVE: "warning",
    TRANSFER_OUT: "warning",
    DROP_OUT: "error",
  };

const headClass =
  "px-gutter-sm py-gutter-xs font-label text-label-sm text-on-surface-variant whitespace-nowrap";
const inputClass =
  "w-full min-w-0 min-h-9 px-2 py-1 rounded-sm border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20";

export function ConnectedPromotionEditor({
  sourceYear,
  targetYear,
  disabled = false,
  onSubmitted,
}: ConnectedPromotionEditorProps) {
  const roster = useKeyedLoad(`promotion-source-roster:${targetYear}`, () =>
    promotionsApi.sourceRoster(targetYear),
  );

  const [draftState, setDraftState] = useState<{
    source: SourceRosterStudent[] | null;
    rows: ConnectedDraftRow[];
  }>({ source: null, rows: [] });
  const [gradeFilter, setGradeFilter] = useState<string>("");
  const [classFilter, setClassFilter] = useState<string>("");
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const rows = useMemo(
    () =>
      draftState.source === roster.data
        ? draftState.rows
        : roster.data
          ? toConnectedDraftRows(roster.data)
          : [],
    [draftState, roster.data],
  );

  function updateRows(updater: (current: ConnectedDraftRow[]) => ConnectedDraftRow[]) {
    setError(null);
    setDraftState((prev) => {
      const current =
        prev.source === roster.data
          ? prev.rows
          : roster.data
            ? toConnectedDraftRows(roster.data)
            : [];
      return { source: roster.data, rows: updater(current) };
    });
  }

  const classOptions = useMemo(() => {
    const set = new Set<string>();
    for (const row of rows) {
      if (gradeFilter && row.current_grade !== gradeFilter) continue;
      if (row.current_class.trim()) set.add(row.current_class.trim());
    }
    return [...set].sort((a, b) => Number(a) - Number(b));
  }, [gradeFilter, rows]);

  const visibleRows = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (gradeFilter && row.current_grade !== gradeFilter) return false;
      if (classFilter && row.current_class !== classFilter) return false;
      if (!keyword) return true;
      const seat = `${row.current_grade}${row.current_class}${String(row.current_number).padStart(2, "0")}`;
      return `${row.name} ${row.student_uid ?? ""} ${seat}`.toLowerCase().includes(keyword);
    });
  }, [classFilter, gradeFilter, query, rows]);

  const configuredCount = useMemo(
    () =>
      rows.filter(
        (row) =>
          row.action !== "" ||
          row.next_grade.trim() !== "" ||
          row.next_class.trim() !== "" ||
          row.next_number.trim() !== "",
      ).length,
    [rows],
  );

  function patchRow(key: string, patch: Partial<ConnectedDraftRow>) {
    updateRows((prev) =>
      prev.map((row) => {
        if (row.key !== key) return row;
        return { ...row, ...patch };
      }),
    );
  }

  function handleNextGradeChange(row: ConnectedDraftRow, value: string) {
    const curGrade = Number(row.current_grade);
    const nextGrade = value.trim() ? Number(value) : null;
    const nextAction =
      nextGrade !== null && Number.isInteger(curGrade)
        ? (deriveConnectedAction(curGrade, nextGrade) ?? "")
        : row.action === "PROMOTE" || row.action === "RETAIN"
          ? ""
          : row.action;
    patchRow(row.key, {
      next_grade: value,
      action: nextAction,
    });
  }

  function handleActionChange(row: ConnectedDraftRow, action: "" | ConnectedAssignmentAction) {
    if (
      action === "GRADUATE" ||
      action === "LEAVE" ||
      action === "TRANSFER_OUT" ||
      action === "DROP_OUT"
    ) {
      patchRow(row.key, {
        action,
        next_grade: "",
        next_class: "",
        next_number: "",
      });
      return;
    }
    patchRow(row.key, { action });
  }

  function addManualRow() {
    updateRows((prev) => [
      ...prev,
      {
        key: `manual-${Date.now()}-${prev.length}`,
        student_id: null,
        student_uid: null,
        name: "",
        enrollment_status: "ENROLLED",
        current_grade: gradeFilter || "1",
        current_class: classFilter || "1",
        current_number: "",
        next_grade: "",
        next_class: "",
        next_number: "",
        department: "",
        action: "",
      },
    ]);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (disabled || isSubmitting) return;
    const { entries, errors } = validateAndBuildConnectedEntries(rows);
    if (errors.length > 0) {
      setError(errors[0]);
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const result = await promotionsApi.submitConnectedAssignments({
        target_year: targetYear,
        entries,
      });
      await onSubmitted(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "연결 반편성 명단을 저장하지 못했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const busy = disabled || isSubmitting;

  return (
    <form
      aria-busy={busy}
      onSubmit={(event) => void handleSubmit(event)}
      className="flex flex-col gap-gutter-md"
    >
      <p className="font-body text-body-sm text-on-surface-variant text-pretty">
        {sourceYear}학년도 학년·반·번호 옆에 {targetYear}학년도 반편성(학년·반·번호)을 바로 연결해
        입력하세요. 비워 둔 행은 이번 반영에서 제외됩니다.
      </p>

      {roster.error ? <ErrorNotice onRetry={roster.reload}>{roster.error}</ErrorNotice> : null}
      {error ? (
        <div
          role="alert"
          className="rounded-md bg-error-container px-gutter-md py-gutter-sm text-error font-body text-body-sm"
        >
          {error}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex flex-wrap items-center gap-gutter-xs">
          <Button
            type="button"
            variant="secondary"
            size="compact"
            disabled={busy || rows.length === 0}
            onClick={() => updateRows((prev) => applyDefaultPromotions(prev))}
          >
            1·2학년 자동 +1학년 채우기
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="compact"
            disabled={busy || rows.length === 0}
            onClick={() => updateRows((prev) => applyThirdGradeGraduation(prev))}
          >
            3학년 졸업 처리
          </Button>
          <Button
            type="button"
            variant="text"
            size="compact"
            disabled={busy || !roster.data}
            onClick={() => {
              if (roster.data) updateRows(() => toConnectedDraftRows(roster.data!));
            }}
          >
            입력 초기화
          </Button>
          <Button type="button" variant="text" size="compact" disabled={busy} onClick={addManualRow}>
            + 직접 행 추가
          </Button>
        </div>

        <span className="font-label text-label-md text-on-surface-variant tabular-nums">
          전체 {rows.length}명 · 입력 {configuredCount}명
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-gutter-sm">
        <select
          aria-label="현재 학년 필터"
          value={gradeFilter}
          onChange={(event) => {
            setGradeFilter(event.target.value);
            setClassFilter("");
          }}
          className="min-h-10 pl-gutter-sm pr-gutter-xl rounded-md border border-outline-variant/60 bg-surface-container-lowest font-label text-label-md text-on-surface"
        >
          <option value="">전체 학년</option>
          <option value="1">1학년</option>
          <option value="2">2학년</option>
          <option value="3">3학년</option>
        </select>
        <select
          aria-label="현재 반 필터"
          value={classFilter}
          onChange={(event) => setClassFilter(event.target.value)}
          className="min-h-10 pl-gutter-sm pr-gutter-xl rounded-md border border-outline-variant/60 bg-surface-container-lowest font-label text-label-md text-on-surface"
        >
          <option value="">전체 반</option>
          {classOptions.map((c) => (
            <option key={c} value={c}>
              {c}반
            </option>
          ))}
        </select>
        <div className="relative flex-1 min-w-[180px]">
          <Icon
            name="search"
            className="text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="search"
            aria-label="학생 이름 또는 학번 검색"
            placeholder="이름 또는 학번 검색"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="w-full min-h-10 pl-9 pr-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface"
          />
        </div>
      </div>

      {roster.isLoading ? (
        <p className="font-body text-body-sm text-on-surface-variant py-gutter-md">
          {sourceYear}학년도 재적 학생 명단을 불러오는 중...
        </p>
      ) : visibleRows.length === 0 ? (
        <p className="font-body text-body-sm text-on-surface-variant py-gutter-md">
          표시할 학생이 없습니다.
        </p>
      ) : (
        <div className="max-h-[420px] overflow-auto rounded-md border border-outline-variant/50 bg-surface-container-lowest">
          <table className="w-full border-collapse text-left">
            <thead className="bg-surface-container-low/70 border-b border-outline-variant/40 sticky top-0 z-10">
              <tr>
                <th scope="col" className={headClass}>
                  학생
                </th>
                <th scope="col" className={headClass}>
                  현재 {sourceYear}학년도 (학년·반·번호)
                </th>
                <th scope="col" className={headClass}>
                  다음 {targetYear}학년도 (학년·반·번호)
                </th>
                <th scope="col" className={headClass}>
                  처리 구분
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30 font-body text-body-sm text-on-surface tabular-nums">
              {visibleRows.map((row) => {
                const isManual = row.student_id === null;
                const noNextAssignment =
                  row.action === "GRADUATE" ||
                  row.action === "LEAVE" ||
                  row.action === "TRANSFER_OUT" ||
                  row.action === "DROP_OUT";
                const resolvedAction = deriveConnectedAction(
                  Number(row.current_grade) || null,
                  row.next_grade.trim() ? Number(row.next_grade) : null,
                  row.action,
                );

                return (
                  <tr key={row.key}>
                    <td className="px-gutter-sm py-gutter-xs whitespace-nowrap">
                      {isManual ? (
                        <input
                          type="text"
                          aria-label="직접 입력 학생 이름"
                          placeholder="이름(선택)"
                          value={row.name}
                          disabled={busy}
                          onChange={(event) => patchRow(row.key, { name: event.target.value })}
                          className={cn(inputClass, "w-28")}
                        />
                      ) : (
                        <div className="flex flex-col">
                          <span className="font-title text-title-sm text-on-surface">
                            {row.name}
                          </span>
                          {row.student_uid ? (
                            <span className="font-label text-label-sm text-on-surface-variant">
                              {row.student_uid}
                            </span>
                          ) : null}
                        </div>
                      )}
                    </td>
                    <td className="px-gutter-sm py-gutter-xs whitespace-nowrap">
                      {isManual ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={1}
                            max={3}
                            aria-label="현재 학년"
                            value={row.current_grade}
                            disabled={busy}
                            onChange={(event) =>
                              patchRow(row.key, { current_grade: event.target.value })
                            }
                            className={cn(inputClass, "w-14 text-center")}
                          />
                          <span>-</span>
                          <input
                            type="number"
                            min={1}
                            max={127}
                            aria-label="현재 반"
                            value={row.current_class}
                            disabled={busy}
                            onChange={(event) =>
                              patchRow(row.key, { current_class: event.target.value })
                            }
                            className={cn(inputClass, "w-14 text-center")}
                          />
                          <span>-</span>
                          <input
                            type="number"
                            min={1}
                            max={127}
                            aria-label="현재 번호"
                            placeholder="번호"
                            value={row.current_number}
                            disabled={busy}
                            onChange={(event) =>
                              patchRow(row.key, { current_number: event.target.value })
                            }
                            className={cn(inputClass, "w-16 text-center")}
                          />
                        </div>
                      ) : (
                        <span className="font-label text-label-md text-on-surface-variant">
                          {row.current_grade}학년 {row.current_class}반 {row.current_number}번
                        </span>
                      )}
                    </td>
                    <td className="px-gutter-sm py-gutter-xs whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <select
                          aria-label={`${row.name || "학생"} 다음 학년`}
                          value={row.next_grade}
                          disabled={busy || noNextAssignment}
                          onChange={(event) => handleNextGradeChange(row, event.target.value)}
                          className={cn(inputClass, "w-24 disabled:opacity-50")}
                        >
                          <option value="">학년</option>
                          <option value="1">1학년</option>
                          <option value="2">2학년</option>
                          <option value="3">3학년</option>
                        </select>
                        <input
                          type="number"
                          min={1}
                          max={127}
                          aria-label={`${row.name || "학생"} 다음 반`}
                          placeholder="반"
                          value={row.next_class}
                          disabled={busy || noNextAssignment}
                          onChange={(event) =>
                            patchRow(row.key, { next_class: event.target.value })
                          }
                          className={cn(inputClass, "w-16 text-center disabled:opacity-50")}
                        />
                        <input
                          type="number"
                          min={1}
                          max={127}
                          aria-label={`${row.name || "학생"} 다음 번호`}
                          placeholder="번호"
                          value={row.next_number}
                          disabled={busy || noNextAssignment}
                          onChange={(event) =>
                            patchRow(row.key, { next_number: event.target.value })
                          }
                          className={cn(inputClass, "w-16 text-center disabled:opacity-50")}
                        />
                      </div>
                    </td>
                    <td className="px-gutter-sm py-gutter-xs whitespace-nowrap">
                      <div className="flex items-center gap-gutter-xs">
                        <select
                          aria-label={`${row.name || "학생"} 진급 구분`}
                          value={row.action}
                          disabled={busy}
                          onChange={(event) =>
                            handleActionChange(
                              row,
                              event.target.value as "" | ConnectedAssignmentAction,
                            )
                          }
                          className={cn(inputClass, "w-24")}
                        >
                          <option value="">자동</option>
                          <option value="PROMOTE">진급</option>
                          <option value="RETAIN">유급</option>
                          {row.current_grade === "3" ? <option value="GRADUATE">졸업</option> : null}
                          <option value="LEAVE">휴학</option>
                          <option value="TRANSFER_OUT">전출</option>
                          <option value="DROP_OUT">자퇴</option>
                        </select>
                        {resolvedAction ? (
                          <Badge tone={ACTION_TONES[resolvedAction]} size="sm">
                            {ACTION_LABELS[resolvedAction]}
                          </Badge>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-gutter-sm">
        <Button type="submit" disabled={busy || configuredCount === 0}>
          {isSubmitting
            ? "반편성 명단을 저장하는 중..."
            : `연결 입력 저장하고 미리보기 (${configuredCount}명)`}
        </Button>
      </div>
    </form>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { mapCriteriaAreas, type CriteriaAreaModel } from "@/app/admin/criteria/areas";
import { DialogButton } from "@/components/dialogs/dialog-button";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import {
  normalizeDate,
  parseNormalizedNumber,
  submissionsApi,
  teacherApi,
  todayKstIso,
  useAcademicYear,
  criteriaApi,
} from "@/lib/api";
import { cn } from "@/lib/cn";

export type RecordRegisterData = {
  preselectedStudentId?: number;
  preselectedStudentName?: string;
  preselectedItemId?: number;
  preselectedAreaId?: number;
  onSaved?: () => void | Promise<void>;
};

type StudentOption = {
  student_id: number;
  name: string;
  grade: number;
  class_no: number;
  number: number;
};

type EntryDraft = {
  student_id: number;
  label: string;
  score: string;
  content: string;
  activity_date: string;
};

const columns = [
  { caption: "학생", className: "px-gutter-md" },
  { caption: "점수", className: "px-gutter-sm text-right" },
  { caption: "취득 내역", className: "px-gutter-sm" },
  { caption: "취득일", className: "px-gutter-md" },
];

export default function RecordRegisterDialog() {
  const data = useDialogData<RecordRegisterData>({});
  const { close } = useDialog();
  const { year } = useAcademicYear();

  const [areas, setAreas] = useState<CriteriaAreaModel[]>([]);
  const [selectedAreaId, setSelectedAreaId] = useState<number>(data.preselectedAreaId ?? 0);
  const [selectedItemId, setSelectedItemId] = useState<number>(data.preselectedItemId ?? 0);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [search, setSearch] = useState("");
  const [entries, setEntries] = useState<EntryDraft[]>([]);
  const [defaultScore, setDefaultScore] = useState("10");
  const [defaultContent, setDefaultContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [tree, rosterRes] = await Promise.all([
          criteriaApi.getTree({ year }),
          teacherApi.students({ year, page: 1, size: 100 }).catch(() => ({ data: [] as unknown[] })),
        ]);
        if (!active) return;

        const mappedAreas = mapCriteriaAreas(tree.areas as Array<Record<string, unknown>>);
        setAreas(mappedAreas);
        const firstArea =
          mappedAreas.find((area) => area.area_id === data.preselectedAreaId) ?? mappedAreas[0];
        if (firstArea) {
          setSelectedAreaId(firstArea.area_id);
          const firstItem =
            firstArea.items.find((item) => item.item_id === data.preselectedItemId) ??
            firstArea.items[0];
          if (firstItem) {
            setSelectedItemId(firstItem.item_id);
            setDefaultScore(String(Math.min(10, firstItem.max_score)));
          }
        }

        const rawStudents = Array.isArray(rosterRes.data)
          ? (rosterRes.data as Array<Record<string, unknown>>)
          : [];
        const list: StudentOption[] = rawStudents.map((s) => ({
          student_id: Number(s.student_id ?? 0),
          name: String(s.name ?? ""),
          grade: Number(s.grade ?? 0),
          class_no: Number(s.class_no ?? 0),
          number: Number(s.number ?? 0),
        }));
        setStudents(list);

        if (data.preselectedStudentId) {
          const matched = list.find((s) => s.student_id === data.preselectedStudentId);
          const label = matched
            ? `${matched.name} ${matched.grade}${matched.class_no}${String(matched.number).padStart(2, "0")}`
            : data.preselectedStudentName ?? `#${data.preselectedStudentId}`;
          setEntries([
            {
              student_id: data.preselectedStudentId,
              label,
              score: "10",
              content: "",
              activity_date: todayKstIso(),
            },
          ]);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "기준표/학생 목록을 불러오지 못했습니다.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [year, data.preselectedAreaId, data.preselectedItemId, data.preselectedStudentId, data.preselectedStudentName]);

  const currentArea = areas.find((area) => area.area_id === selectedAreaId) ?? areas[0];
  const currentItems = currentArea?.items ?? [];

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students.slice(0, 12);
    return students
      .filter((s) => {
        const code = `${s.grade}${s.class_no}${String(s.number).padStart(2, "0")}`;
        return s.name.toLowerCase().includes(q) || code.includes(q);
      })
      .slice(0, 20);
  }, [students, search]);

  function toggleStudent(student: StudentOption) {
    const code = `${student.grade}${student.class_no}${String(student.number).padStart(2, "0")}`;
    setEntries((prev) => {
      if (prev.some((entry) => entry.student_id === student.student_id)) {
        return prev.filter((entry) => entry.student_id !== student.student_id);
      }
      return [
        ...prev,
        {
          student_id: student.student_id,
          label: `${student.name} ${code}`,
          score: defaultScore,
          content: defaultContent,
          activity_date: todayKstIso(),
        },
      ];
    });
  }

  function updateEntry(studentId: number, patch: Partial<EntryDraft>) {
    setEntries((prev) =>
      prev.map((entry) => (entry.student_id === studentId ? { ...entry, ...patch } : entry)),
    );
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!selectedItemId) {
      setError("평가 항목을 선택하세요.");
      return;
    }
    if (entries.length === 0) {
      setError("대상 학생을 1명 이상 선택하세요.");
      return;
    }

    const normalizedEntries = [];
    for (const entry of entries) {
      const score = parseNormalizedNumber(entry.score);
      if (score === null || score < 0 || score > 999.99) {
        setError(`${entry.label}: 점수는 0 ~ 999.99 범위여야 합니다.`);
        return;
      }
      const dateStr = normalizeDate(entry.activity_date);
      if (!dateStr) {
        setError(`${entry.label}: 활동일 형식(YYYY-MM-DD)이 올바르지 않습니다.`);
        return;
      }
      normalizedEntries.push({
        student_id: entry.student_id,
        score,
        content: entry.content.trim() || null,
        activity_date: dateStr,
      });
    }

    setIsSubmitting(true);
    setError(null);
    try {
      if (normalizedEntries.length === 1) {
        const single = normalizedEntries[0];
        // BE-3: POST /submissions/direct with activity_date
        await submissionsApi.directGrant({
          student_id: single.student_id,
          item_id: selectedItemId,
          score: single.score,
          content: single.content,
          activity_date: single.activity_date,
        });
      } else {
        // BE-3: POST /submissions/batch with differential entries array
        const res = await submissionsApi.batchGrant({
          item_id: selectedItemId,
          entries: normalizedEntries,
        });
        if (res.failed_count > 0) {
          setError(
            `${res.registered_count}명 등록 성공, ${res.failed_count}명 실패 (${(res.failures ?? [])
              .map((f) => `${f.student_id ?? f.student_uuid}: ${f.code}`)
              .join(", ")})`,
          );
          await data.onSaved?.();
          setIsSubmitting(false);
          return;
        }
      }
      await data.onSaved?.();
      close();
    } catch (err) {
      setError(err instanceof Error ? err.message : "실적 등록 중 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="direct-record-title"
      describedBy="direct-record-desc"
      className="max-w-[740px]"
    >
      <DialogHeader
        titleId="direct-record-title"
        title="임의 실적 직접 · 일괄 등록"
        descriptionId="direct-record-desc"
        description="1명은 단건 직접 부여(direct), 2명 이상은 차등 일괄 부여(batch entries)로 즉시 인정됩니다."
      />
      <form aria-busy={isSubmitting} onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
          >
            <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
            <span className="min-w-0 break-words">{error}</span>
          </div>
        ) : null}
        <fieldset disabled={isSubmitting} className="contents">
          <div className="flex flex-col gap-gutter-xs">
            <div className="grid grid-cols-2 gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="rec-area" className="font-label text-label-md text-on-surface">
                  인증 영역
                </label>
                <select
                  id="rec-area"
                  value={selectedAreaId}
                  onChange={(event) => {
                    const nextId = Number(event.target.value);
                    setSelectedAreaId(nextId);
                    const nextArea = areas.find((a) => a.area_id === nextId);
                    setSelectedItemId(nextArea?.items[0]?.item_id ?? 0);
                  }}
                  className="w-full min-h-10 px-gutter-md py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                >
                  {areas.map((area) => (
                    <option key={area.area_id} value={area.area_id}>
                      {area.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="rec-item" className="font-label text-label-md text-on-surface">
                  평가 항목
                </label>
                <select
                  id="rec-item"
                  value={selectedItemId}
                  onChange={(event) => setSelectedItemId(Number(event.target.value))}
                  className="w-full min-h-10 px-gutter-md py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                >
                  {currentItems.map((item) => (
                    <option key={item.item_id} value={item.item_id}>
                      {item.name} (상한 {item.max_score}점)
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-start">
              <DialogButton
                dialog="temp-item-create"
                className="inline-flex items-center gap-gutter-xs py-gutter-xs rounded-sm text-primary font-label hover:underline whitespace-nowrap"
              >
                <Icon name="note_add" className="text-[16px]" />
                <span className="font-label text-label-md">
                  기준표에 없는 활동이면 일회용 임시 항목 만들기
                </span>
              </DialogButton>
            </div>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <div className="grid grid-cols-12 gap-gutter-sm">
              <div className="col-span-6 relative">
                <Icon
                  name="search"
                  className="text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
                />
                <input
                  id="student-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="학번 또는 이름으로 학생 검색"
                  className="w-full min-h-10 pl-10 pr-gutter-md py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <input
                type="number"
                min={0}
                max={999.99}
                step="0.01"
                value={defaultScore}
                onChange={(event) => setDefaultScore(event.target.value)}
                aria-label="기본 점수"
                placeholder="기본 점수"
                className="col-span-2 min-h-10 px-gutter-sm py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-right tabular-nums"
              />
              <input
                type="text"
                value={defaultContent}
                onChange={(event) => setDefaultContent(event.target.value)}
                aria-label="기본 취득 내역"
                placeholder="기본 취득 내역"
                className="col-span-4 min-h-10 px-gutter-sm py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm"
              />
            </div>

            {loading ? (
              <p className="font-body text-body-sm text-on-surface-variant">학생 목록 로딩 중...</p>
            ) : (
              <div
                className="flex flex-wrap items-center gap-gutter-xs"
                role="group"
                aria-label="대상 학생 선택"
              >
                {filteredStudents.map((student) => {
                  const active = entries.some((e) => e.student_id === student.student_id);
                  const code = `${student.grade}${student.class_no}${String(student.number).padStart(2, "0")}`;
                  return (
                    <button
                      key={student.student_id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleStudent(student)}
                      className={cn(
                        "px-gutter-sm py-1 rounded-full font-label text-label-md border transition-colors",
                        active
                          ? "bg-primary text-on-primary border-primary"
                          : "bg-surface-container-lowest text-on-surface border-outline-variant/60 hover:bg-surface-container-low",
                      )}
                    >
                      {student.name} {code}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-surface-container-lowest rounded-md border border-outline-variant/50 overflow-hidden">
            <table className="w-full border-collapse text-left">
              <thead className="bg-surface-container-low/70 border-b border-outline-variant/40">
                <tr>
                  {columns.map((item) => (
                    <th
                      key={item.caption}
                      scope="col"
                      className={cn(
                        "py-gutter-xs font-label text-label-md text-on-surface-variant whitespace-nowrap",
                        item.className,
                      )}
                    >
                      {item.caption}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30">
                {entries.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-gutter-md py-gutter-md text-center font-body text-body-sm text-on-surface-variant"
                    >
                      위에서 대상 학생을 선택하세요.
                    </td>
                  </tr>
                ) : (
                  entries.map((entry) => (
                    <tr key={entry.student_id}>
                      <td className="px-gutter-md py-gutter-xs font-title text-title-md text-on-surface whitespace-nowrap tabular-nums">
                        {entry.label}
                      </td>
                      <td className="px-gutter-sm py-gutter-xs text-right">
                        <input
                          type="number"
                          min={0}
                          max={999.99}
                          step="0.01"
                          required
                          value={entry.score}
                          onChange={(event) =>
                            updateEntry(entry.student_id, { score: event.target.value })
                          }
                          aria-label={`${entry.label} 점수`}
                          className="w-20 px-gutter-sm py-gutter-xs rounded-sm border border-outline-variant/50 bg-surface-container-low font-body text-body-sm text-on-surface text-right tabular-nums"
                        />
                      </td>
                      <td className="px-gutter-sm py-gutter-xs">
                        <input
                          type="text"
                          maxLength={200}
                          value={entry.content}
                          onChange={(event) =>
                            updateEntry(entry.student_id, { content: event.target.value })
                          }
                          aria-label={`${entry.label} 취득 내역`}
                          placeholder="취득 내역 (선택)"
                          className="w-full px-gutter-sm py-gutter-xs rounded-sm border border-outline-variant/50 bg-surface-container-low font-body text-body-sm text-on-surface"
                        />
                      </td>
                      <td className="px-gutter-md py-gutter-xs">
                        <input
                          type="date"
                          required
                          value={entry.activity_date}
                          onChange={(event) =>
                            updateEntry(entry.student_id, { activity_date: event.target.value })
                          }
                          aria-label={`${entry.label} 취득일`}
                          className="w-36 px-gutter-sm py-gutter-xs rounded-sm border border-outline-variant/50 bg-surface-container-low font-body text-body-sm text-on-surface tabular-nums"
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div
            role="note"
            className="rounded-md bg-info-container/60 px-gutter-md py-gutter-sm flex items-start gap-gutter-sm"
          >
            <Icon name="info" className="text-[18px] text-info mt-0.5 shrink-0" />
            <p className="font-body text-body-sm text-on-info-container text-pretty tabular-nums">
              등록하면 바로 인정완료(3)로 처리됩니다. 활동일은 KST 기준으로 미래 날짜를 지정할 수
              없습니다.
            </p>
          </div>
          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button
              variant="primary"
              size="md"
              pill
              type="submit"
              disabled={entries.length === 0 || isSubmitting}
              className="gap-gutter-sm"
            >
              <Icon name="check_circle" className="text-[18px]" />
              <span className="font-label text-label-lg tabular-nums">
                {isSubmitting ? "등록 중..." : `${entries.length}명 등록 · 인정`}
              </span>
            </Button>
          </DialogFooter>
        </fieldset>
      </form>
    </DialogFrame>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SelectedStudents } from "@/app/teacher/students/selected-students";
import { formatStudentCode } from "@/app/teacher/students/students";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import {
  ApiError,
  fetchAllPages,
  submissionsApi,
  teacherApi,
  todayKstIso,
  useAcademicYear,
} from "@/lib/api";
import type { TeacherStudentRow } from "@/lib/api/endpoints/teacher";
import { certStatusText } from "@/lib/certification";
import { notifyDataChanged } from "@/lib/data-events";
import { useLatestRequest } from "@/lib/hooks/use-latest-request";

export type AwardRegisterData = {
  onSaved?: () => void | Promise<void>;
};

type AwardResult = {
  awarded_students_count: number;
  serial_numbers: Array<{ student_id: number; serial_no: string }>;
};

type AwardStudent = TeacherStudentRow & { code: string };
type StudentList = { students: AwardStudent[]; truncated: boolean };

/** 확인 창에 이름을 그대로 적는 최대 인원 */
const MAX_CONFIRM_NAMES = 10;

const GRADE_OPTIONS: Array<{ value: "all" | 1 | 2 | 3; label: string }> = [
  { value: "all", label: "전체 학년" },
  { value: 1, label: "1학년" },
  { value: 2, label: "2학년" },
  { value: 3, label: "3학년" },
];
const inputClass =
  "w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20";

function classLabel(student: TeacherStudentRow): string {
  return `${student.grade}학년 ${student.class_no}반 ${student.number}번`;
}

function namesOf(students: AwardStudent[]): string {
  const names = students.slice(0, MAX_CONFIRM_NAMES).map((student) => student.name).join(", ");
  const rest = students.length - MAX_CONFIRM_NAMES;
  return rest > 0 ? `${names} 외 ${rest}명` : names;
}

async function loadAwardStudents(year: number, grade: "all" | 1 | 2 | 3): Promise<StudentList> {
  const { items, truncated } = await fetchAllPages(
    async (page, size) => {
      const res = await teacherApi.students({
        year,
        scope: "all",
        ...(grade === "all" ? {} : { grade }),
        page,
        size,
      });
      return {
        items: res.data ?? [],
        total: res.metadata?.total_elements as number | undefined,
      };
    },
    { key: (student) => student.student_id },
  );
  return {
    students: items
      .sort((a, b) => a.grade - b.grade || a.class_no - b.class_no || a.number - b.number)
      .map((row) => ({ ...row, code: formatStudentCode(row.grade, row.class_no, row.number) })),
    truncated,
  };
}

export default function AwardRegisterDialog() {
  const { onSaved } = useDialogData<AwardRegisterData>({});
  const { year } = useAcademicYear();
  const begin = useLatestRequest();

  /** 불러오는 중이거나 불러오지 못했으면 null */
  const [studentList, setStudentList] = useState<StudentList | null>(null);
  const [gradeFilter, setGradeFilter] = useState<"all" | 1 | 2 | 3>("all");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  /** 학년이나 검색어를 바꿔도 남으므로 번호가 아니라 학생을 그대로 갖고 있다. */
  const [selected, setSelected] = useState<AwardStudent[]>([]);
  const countRef = useRef<HTMLSpanElement>(null);
  const [awardDate, setAwardDate] = useState(() => todayKstIso());
  const [serialPrefix, setSerialPrefix] = useState(`BSSM-MEISTER-${year}`);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AwardResult | null>(null);

  const load = useCallback(async () => {
    const isCurrent = begin();
    try {
      const next = await loadAwardStudents(year, gradeFilter);
      if (isCurrent()) setStudentList(next);
    } catch (err) {
      if (!isCurrent()) return;
      setLoadError(err instanceof ApiError ? err.message : "학생 명단을 불러오지 못했습니다.");
    }
  }, [begin, gradeFilter, year]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const students = studentList?.students ?? [];
  const keyword = query.trim();
  const visibleStudents = students.filter(
    (student) => student.name.includes(keyword) || classLabel(student).includes(keyword),
  );

  function toggle(student: AwardStudent) {
    setSelected((prev) => {
      const others = prev.filter((row) => row.student_id !== student.student_id);
      return others.length < prev.length ? others : [...prev, student];
    });
  }

  /** 누른 이름이 사라지므로 초점을 인원수로 옮긴다. */
  function removeSelected(student: AwardStudent) {
    toggle(student);
    countRef.current?.focus({ preventScroll: true });
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isSubmitting || selected.length === 0) return;
    if (
      !window.confirm(
        `학생 ${selected.length}명에게 ${awardDate}자로 인증서를 수여할까요? 이 화면에서는 취소할 수 없습니다.\n\n${namesOf(selected)}`,
      )
    ) {
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      const prefix = serialPrefix.trim();
      const res = (await submissionsApi.award({
        student_ids: selected.map((student) => student.student_id),
        award_date: awardDate,
        ...(prefix ? { serial_prefix: prefix } : {}),
        year,
      })) as AwardResult;
      setResult(res);
      notifyDataChanged("submissions");
      await onSaved?.();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "인증서를 수여하지 못했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="award-register-title"
      describedBy="award-register-desc"
      busy={isSubmitting}
      className="max-w-[580px]"
    >
      <DialogHeader
        titleId="award-register-title"
        title={result ? "인증서를 수여했습니다" : "공식 수여 등록"}
        descriptionId="award-register-desc"
        description={
          result
            ? `${result.awarded_students_count}명의 인증서 번호입니다`
            : `${year}학년도 학생에게 인증서 번호를 발급합니다`
        }
      />
      {result ? (
        <>
          <ul
            role="status"
            className="rounded-md bg-surface-container-lowest border border-outline-variant/40 divide-y divide-outline-variant/30 max-h-72 overflow-y-auto"
          >
            {result.serial_numbers.map((item) => {
              const student = selected.find((row) => row.student_id === item.student_id);
              return (
                <li
                  key={item.student_id}
                  className="px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-x-gutter-md font-body text-body-md text-on-surface tabular-nums"
                >
                  <span>{student ? `${student.name} · ${classLabel(student)}` : "학생"}</span>
                  <span className="font-mono text-mono-sm select-all">{item.serial_no}</span>
                </li>
              );
            })}
          </ul>
          <DialogFooter>
            <Button variant="primary" size="md" pill closesDialog>
              확인
            </Button>
          </DialogFooter>
        </>
      ) : (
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
          <fieldset disabled={isSubmitting} className="contents">
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-gutter-sm">
                <label htmlFor="award-search" className="font-label text-label-md text-on-surface">
                  수여할 학생
                </label>
                <span
                  ref={countRef}
                  tabIndex={-1}
                  aria-live="polite"
                  className="font-label text-label-md text-primary tabular-nums focus:outline-hidden"
                >
                  {selected.length}명 선택
                </span>
              </div>
              {selected.length > 0 ? (
                <SelectedStudents students={selected} onRemove={removeSelected} />
              ) : null}
              {loadError ? (
                <div
                  role="alert"
                  className="rounded-md bg-error-container px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm text-error font-body text-body-sm"
                >
                  <span>{loadError}</span>
                  <Button
                    variant="secondary"
                    size="compact"
                    onClick={() => {
                      setLoadError(null);
                      void load();
                    }}
                    className="shrink-0"
                  >
                    다시 시도
                  </Button>
                </div>
              ) : (
                <>
                  <div className="flex flex-col sm:flex-row gap-gutter-sm">
                    <select
                      aria-label="학년 선택"
                      value={gradeFilter}
                      onChange={(event) => {
                        const value = event.target.value;
                        setStudentList(null);
                        setGradeFilter(value === "all" ? "all" : (Number(value) as 1 | 2 | 3));
                      }}
                      className={`${inputClass} sm:w-36 shrink-0`}
                    >
                      {GRADE_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    <input
                      id="award-search"
                      type="search"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="이름이나 학년·반으로 찾기"
                      className={inputClass}
                    />
                  </div>
                  <div className="rounded-md bg-surface-container-lowest border border-outline-variant/40 max-h-56 overflow-y-auto divide-y divide-outline-variant/30">
                    {visibleStudents.length === 0 ? (
                      <p className="p-gutter-md text-center font-body text-body-sm text-on-surface-variant">
                        {!studentList
                          ? "학생 명단을 불러오는 중..."
                          : students.length === 0
                            ? `${year}학년도 학생이 없습니다.`
                            : "찾는 학생이 없습니다."}
                      </p>
                    ) : (
                      visibleStudents.map((student) => (
                        <label
                          key={student.student_id}
                          className="min-h-11 px-gutter-md py-gutter-xs flex items-center gap-gutter-sm cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={selected.some((row) => row.student_id === student.student_id)}
                            onChange={() => toggle(student)}
                            className="rounded-xs border-outline-variant text-primary focus:ring-primary"
                          />
                          <span className="flex-1 min-w-0 font-body text-body-md text-on-surface">
                            {student.name}{" "}
                            <span className="text-body-sm text-on-surface-variant tabular-nums">
                              {classLabel(student)}
                            </span>
                          </span>
                          <span className="font-label text-label-md text-on-surface-variant shrink-0">
                            {certStatusText(student.cert_status)}
                          </span>
                        </label>
                      ))
                    )}
                  </div>
                  {studentList?.truncated ? (
                    <p className="font-body text-body-sm text-error">
                      학생이 많아 일부만 불러왔습니다.
                    </p>
                  ) : null}
                </>
              )}
            </div>
            <div className="grid sm:grid-cols-2 gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="award-date" className="font-label text-label-md text-on-surface">
                  수여일
                </label>
                <input
                  id="award-date"
                  type="date"
                  required
                  value={awardDate}
                  onChange={(event) => setAwardDate(event.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="award-prefix" className="font-label text-label-md text-on-surface">
                  인증서 번호 앞부분 (선택)
                </label>
                <input
                  id="award-prefix"
                  type="text"
                  maxLength={70}
                  pattern="[A-Za-z0-9_\-]+"
                  title="영문, 숫자, 밑줄(_), 하이픈(-)만 쓸 수 있습니다"
                  value={serialPrefix}
                  onChange={(event) => setSerialPrefix(event.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
            <p className="font-body text-body-sm text-on-surface-variant text-pretty">
              인증 기준 충족 여부와 관계없이 수여할 수 있습니다. 심의 대기 중인 실적이 있는 학생은 심의 완료 후 수여하세요.
            </p>
            <DialogFooter>
              <Button variant="text" size="compact" pill closesDialog>
                취소
              </Button>
              <Button
                variant="primary"
                size="md"
                pill
                type="submit"
                disabled={selected.length === 0}
                className="gap-gutter-sm"
              >
                <Icon name="workspace_premium" className="text-[18px]" />
                {isSubmitting
                  ? "수여하는 중..."
                  : selected.length > 0
                    ? `${selected.length}명 수여`
                    : "수여"}
              </Button>
            </DialogFooter>
          </fieldset>
        </form>
      )}
    </DialogFrame>
  );
}

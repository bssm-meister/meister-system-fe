"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  certStatusText,
  certStatusTone,
  formatHours,
  formatScore,
} from "@/lib/certification";
import { ErrorNotice } from "@/components/ui/error-notice";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";
import { usePagedList } from "@/lib/hooks/use-paged-list";
import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";
import { EmptyCard } from "@/components/ui/list-card";
import { Pagination } from "@/components/ui/pagination";
import { EmptyRow } from "@/components/ui/table-rows";
import { useAcademicYear } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useDataChanged } from "@/lib/data-events";
import { filterSelectClass, GradeClassFilter, useGradeClassFilter } from "./class-filter";
import {
  filterAndSortRoster,
  formatStudentCode,
  loadStudents,
  type ClassStudentRow,
  type StudentSortBy,
} from "./students";

const cellClass = "px-gutter-sm py-gutter-sm whitespace-nowrap tabular-nums";
const headClass = cn(cellClass, "font-label text-label-md text-on-surface-variant");

const codeOf = (student: ClassStudentRow) =>
  formatStudentCode(student.grade, student.class_no, student.number);
const hrefOf = (student: ClassStudentRow) => `/teacher/students/${student.student_id}`;

export function StudentRoster() {
  const router = useRouter();
  const { year } = useAcademicYear();
  const [sortBy, setSortBy] = useState<StudentSortBy>("student_number");
  const { data, error, isLoading, reload } = useKeyedLoad(`roster:${year}:${sortBy}`, () =>
    loadStudents(year, sortBy),
  );
  useDataChanged("submissions", reload);
  useDataChanged("points", reload);
  useDataChanged("volunteer", reload);

  const all = data?.items ?? [];
  const gradeClassFilter = useGradeClassFilter(all);
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");

  const statusOptions = [...new Set(all.map((student) => student.cert_status))];
  const activeStatus = statusOptions.includes(status) ? status : "";
  const keyword = query.trim().toLowerCase();
  const students = filterAndSortRoster(all, {
    grades: gradeClassFilter.grades,
    classNos: gradeClassFilter.classNos,
    certStatus: activeStatus,
    query: keyword,
    sortBy,
  });
  const { rows, page, totalPages, setPage, range } = usePagedList(
    students,
    [year, gradeClassFilter.value, activeStatus, keyword, sortBy].join("|"),
  );
  const emptyText = isLoading
    ? "학생 목록을 불러오는 중..."
    : !data
      ? "목록을 다시 불러오면 여기에 나타납니다."
      : all.length > 0
        ? "조건에 맞는 학생이 없습니다."
        : "이 학년도에 등록된 학생이 없습니다.";

  return (
    <div className="flex flex-col gap-gutter-sm">
      <div className="flex flex-wrap items-center gap-gutter-sm">
        <GradeClassFilter filter={gradeClassFilter} className="max-lg:w-full" />
        <select
          aria-label="인증 상태"
          className={cn(filterSelectClass, "max-lg:flex-1")}
          value={activeStatus}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="">모든 인증 상태</option>
          {statusOptions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <select
          aria-label="정렬 기준"
          className={cn(filterSelectClass, "max-lg:flex-1")}
          value={sortBy}
          onChange={(event) => setSortBy(event.target.value as StudentSortBy)}
        >
          <option value="student_number">학번순</option>
          <option value="score_desc">점수순 (높은순)</option>
          <option value="score_asc">점수순 (낮은순)</option>
        </select>
        <div className="relative max-lg:w-full lg:w-64">
          <Icon
            name="search"
            className="text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
          />
          <input
            type="search"
            placeholder="이름 또는 학번 검색"
            aria-label="이름 또는 학번 검색"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="w-full min-h-10 pl-9 pr-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface placeholder:text-on-surface-variant"
          />
        </div>
        {data ? (
          <span
            aria-live="polite"
            className="font-label text-label-md text-on-surface-variant tabular-nums"
          >
            {students.length}명{range ? ` · ${range}` : ""}
          </span>
        ) : null}
      </div>

      {error ? <ErrorNotice onRetry={reload}>{error}</ErrorNotice> : null}
      {data?.truncated ? (
        <p role="note" className="font-body text-body-sm text-on-surface-variant">
          학생이 많아 일부만 불러왔습니다. 보이지 않는 학생이 있을 수 있습니다.
        </p>
      ) : null}

      <ul className="flex flex-col gap-gutter-sm lg:hidden">
        {students.length === 0 ? (
          <li>
            <EmptyCard>{emptyText}</EmptyCard>
          </li>
        ) : null}
        {rows.map((student) => (
          <li key={student.student_id}>
            <Link
              href={hrefOf(student)}
              className="rounded-md border border-outline-variant/60 bg-surface-container-lowest p-gutter-md flex items-center justify-between gap-gutter-sm focus-visible:outline-2 outline-primary"
            >
              <span className="flex flex-col gap-0.5 min-w-0 tabular-nums">
                <span className="font-title text-title-md text-on-surface">
                  {student.name} {codeOf(student)}
                </span>
                <span className="font-body text-body-sm text-on-surface-variant">
                  총점 {formatScore(student.total_score)} · 봉사 {formatHours(student.volunteer_hours)}
                  {student.pending_submissions > 0
                    ? ` · 심사 대기 ${student.pending_submissions}건`
                    : ""}
                  {student.net_demerit > 0 ? ` · 순벌점 ${student.net_demerit}점` : ""}
                </span>
              </span>
              <Badge tone={certStatusTone(student.cert_status)} size="sm">
                {certStatusText(student.cert_status)}
              </Badge>
            </Link>
          </li>
        ))}
      </ul>

      <div className="bg-surface-container-lowest rounded-lg overflow-x-auto max-lg:hidden">
        <table className="w-full border-collapse text-left font-body text-body-md text-on-surface">
          <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
            <tr>
              <th scope="col" className={headClass}>
                학번
              </th>
              <th scope="col" className={headClass}>
                이름
              </th>
              <th scope="col" className={cn(headClass, "text-right")}>
                총점
              </th>
              <th scope="col" className={cn(headClass, "text-right")}>
                심사 대기
              </th>
              <th scope="col" className={cn(headClass, "text-right")}>
                봉사시간
              </th>
              <th scope="col" className={cn(headClass, "text-right")}>
                순벌점
              </th>
              <th scope="col" className={cn(headClass, "pl-gutter-lg")}>
                인증 상태
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/30">
            {students.length === 0 ? <EmptyRow colSpan={7}>{emptyText}</EmptyRow> : null}
            {rows.map((student) => (
              <tr
                key={student.student_id}
                onClick={() => router.push(hrefOf(student))}
                className="cursor-pointer hover:bg-surface-container-low/50 transition-colors duration-state-change"
              >
                <td className={cn(cellClass, "text-on-surface-variant")}>{codeOf(student)}</td>
                <td className={cellClass}>
                  <Link
                    href={hrefOf(student)}
                    onClick={(event) => event.stopPropagation()}
                    className="font-title text-title-md text-on-surface hover:underline rounded-xs focus-visible:outline-2 outline-primary"
                  >
                    {student.name}
                  </Link>
                </td>
                <td className={cn(cellClass, "text-right")}>{formatScore(student.total_score)}</td>
                <td className={cn(cellClass, "text-right")}>
                  {formatScore(student.pending_submissions, "건")}
                </td>
                <td className={cn(cellClass, "text-right")}>
                  {formatHours(student.volunteer_hours)}
                </td>
                <td
                  className={cn(
                    cellClass,
                    "text-right",
                    student.net_demerit >= 20 && "font-medium text-error",
                  )}
                >
                  {formatScore(student.net_demerit)}
                </td>
                <td className={cn(cellClass, "pl-gutter-lg")}>
                  <Badge tone={certStatusTone(student.cert_status)}>
                    {certStatusText(student.cert_status)}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} totalPages={totalPages} onChange={setPage} />
    </div>
  );
}

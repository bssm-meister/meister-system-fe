"use client";

import { useCallback, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { EmptyCard, ListCard } from "@/components/ui/list-card";
import { EmptyRow } from "@/components/ui/table-rows";
import { ApiError, neisExcelApi, useAcademicYear } from "@/lib/api";
import type { AttendanceRecordView } from "@/lib/api/endpoints/neis-excel";

const cellClass = "px-gutter-sm py-gutter-sm whitespace-nowrap";
const headClass = `${cellClass} font-label text-label-md text-on-surface-variant`;
const filterClass =
  "min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-label text-label-md text-on-surface tabular-nums focus:outline-hidden focus:ring-2 focus:ring-primary/40";

function formatTriple(illness: number, unexcused: number, other: number): string {
  return `${illness} / ${unexcused} / ${other}`;
}

function formatSeat(row: AttendanceRecordView): string {
  return `${row.grade}${row.class_no}${String(row.number).padStart(2, "0")}`;
}

export function AttendanceListSection() {
  const { year: activeYear, years } = useAcademicYear();

  const [selectedYear, setSelectedYear] = useState<number>(activeYear);
  const [grade, setGrade] = useState<string>("");
  const [classNo, setClassNo] = useState<string>("");
  const [semester, setSemester] = useState<string>("");

  const [rows, setRows] = useState<AttendanceRecordView[]>([]);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const yearOptions = years.includes(selectedYear) ? years : [selectedYear, ...years];

  const loadAttendance = useCallback(
    async (params: { year: number; grade: string; classNo: string; semester: string }) => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await neisExcelApi.listAttendance({
          year: params.year,
          grade: params.grade ? Number(params.grade) : undefined,
          class_no: params.classNo ? Number(params.classNo) : undefined,
          semester: params.semester === "1" ? 1 : params.semester === "2" ? 2 : undefined,
        });
        setRows(Array.isArray(res) ? res : []);
        setHasLoaded(true);
      } catch (err) {
        setRows([]);
        setError(
          err instanceof ApiError ? err.message : "저장된 출결 현황을 불러오지 못했습니다.",
        );
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  function handleQuerySubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void loadAttendance({ year: selectedYear, grade, classNo, semester });
  }

  return (
    <Card aria-label="저장된 출결 현황 조회" className="gap-gutter-md">
      <CardHeader title="저장된 출결 현황 조회">
        {hasLoaded ? (
          <span className="font-label text-label-md text-on-surface-variant tabular-nums">
            총 {rows.length}건
          </span>
        ) : null}
      </CardHeader>

      <form
        onSubmit={handleQuerySubmit}
        className="flex flex-wrap items-end gap-gutter-xs lg:gap-gutter-sm"
      >
        <label className="flex flex-col gap-1 font-label text-label-sm text-on-surface-variant">
          학년도
          <select
            aria-label="출결 조회 학년도"
            value={selectedYear}
            onChange={(e) => {
              const next = Number(e.target.value);
              setSelectedYear(next);
              if (hasLoaded) void loadAttendance({ year: next, grade, classNo, semester });
            }}
            className={filterClass}
          >
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                {y}학년도
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 font-label text-label-sm text-on-surface-variant">
          학년
          <select
            aria-label="출결 조회 학년"
            value={grade}
            onChange={(e) => {
              const next = e.target.value;
              setGrade(next);
              if (hasLoaded) void loadAttendance({ year: selectedYear, grade: next, classNo, semester });
            }}
            className={filterClass}
          >
            <option value="">전체 학년</option>
            <option value="1">1학년</option>
            <option value="2">2학년</option>
            <option value="3">3학년</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 font-label text-label-sm text-on-surface-variant">
          반
          <select
            aria-label="출결 조회 반"
            value={classNo}
            onChange={(e) => {
              const next = e.target.value;
              setClassNo(next);
              if (hasLoaded) void loadAttendance({ year: selectedYear, grade, classNo: next, semester });
            }}
            className={filterClass}
          >
            <option value="">전체 반</option>
            <option value="1">1반</option>
            <option value="2">2반</option>
            <option value="3">3반</option>
            <option value="4">4반</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 font-label text-label-sm text-on-surface-variant">
          학기
          <select
            aria-label="출결 조회 학기"
            value={semester}
            onChange={(e) => {
              const next = e.target.value;
              setSemester(next);
              if (hasLoaded) void loadAttendance({ year: selectedYear, grade, classNo, semester: next });
            }}
            className={filterClass}
          >
            <option value="">전체 학기</option>
            <option value="1">1학기</option>
            <option value="2">2학기</option>
          </select>
        </label>

        <Button type="submit" variant="primary" size="compact" disabled={isLoading} className="gap-gutter-xs">
          <Icon name="search" className="text-[18px]" />
          {isLoading ? "조회 중..." : "조회"}
        </Button>
      </form>

      {error ? (
        <div
          role="alert"
          className="rounded-md bg-error-container px-gutter-md py-gutter-sm text-error font-body text-body-sm"
        >
          {error}
        </div>
      ) : null}

      {!hasLoaded && !isLoading ? (
        <EmptyCard>
          조건을 선택한 뒤 &lsquo;조회&rsquo;를 눌러 저장된 NEIS 출결 현황을 확인하세요.
        </EmptyCard>
      ) : (
        <>
          <div className="flex flex-col gap-gutter-sm lg:hidden">
            {isLoading ? (
              <EmptyCard>출결 현황을 불러오는 중입니다...</EmptyCard>
            ) : rows.length === 0 ? (
              <EmptyCard>조건에 맞는 출결 기록이 없습니다.</EmptyCard>
            ) : (
              rows.map((row) => {
                const unexcusedAbsence = row.absence_unexcused;
                return (
                  <ListCard
                    key={row.attendance_id}
                    dense
                    title={`${formatSeat(row)} · ${row.student_name}`}
                    caption={
                      <span className="tabular-nums whitespace-normal">
                        {row.semester}학기 · 수업 {row.school_days}일 · 결석(질/미/기){" "}
                        {formatTriple(row.absence_illness, row.absence_unexcused, row.absence_other)} ·
                        지각 {formatTriple(row.tardy_illness, row.tardy_unexcused, row.tardy_other)} ·
                        조퇴 {formatTriple(row.early_leave_illness, row.early_leave_unexcused, row.early_leave_other)} ·
                        결과 {formatTriple(row.result_illness, row.result_unexcused, row.result_other)}
                      </span>
                    }
                    trailing={
                      <Badge tone={unexcusedAbsence > 0 ? "warning" : "success"} size="sm">
                        {row.semester}학기
                      </Badge>
                    }
                  />
                );
              })
            )}
          </div>

          <div className="max-lg:hidden overflow-x-auto rounded-md border border-outline-variant/40 bg-surface-container-lowest">
            <table className="w-full border-collapse text-left">
              <thead className="bg-surface-container-low/60 border-b border-outline-variant/40">
                <tr>
                  <th scope="col" className={headClass}>
                    학번 / 학생명
                  </th>
                  <th scope="col" className={headClass}>
                    학기
                  </th>
                  <th scope="col" className={`${headClass} text-right`}>
                    수업일수
                  </th>
                  <th scope="col" className={`${headClass} text-right`}>
                    결석(질병/미인정/기타)
                  </th>
                  <th scope="col" className={`${headClass} text-right`}>
                    지각
                  </th>
                  <th scope="col" className={`${headClass} text-right`}>
                    조퇴
                  </th>
                  <th scope="col" className={`${headClass} text-right`}>
                    결과
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30 font-body text-body-sm text-on-surface tabular-nums">
                {isLoading ? (
                  <EmptyRow colSpan={7}>출결 현황을 불러오는 중입니다...</EmptyRow>
                ) : rows.length === 0 ? (
                  <EmptyRow colSpan={7}>조건에 맞는 출결 기록이 없습니다.</EmptyRow>
                ) : (
                  rows.map((row) => (
                    <tr key={row.attendance_id} className="hover:bg-surface-container-low/40">
                      <td className={cellClass}>
                        <span className="font-mono text-mono-sm text-on-surface-variant mr-1.5">
                          {formatSeat(row)}
                        </span>
                        <span className="font-title text-title-md text-on-surface">
                          {row.student_name}
                        </span>
                      </td>
                      <td className={cellClass}>
                        <Badge tone="serenity" size="sm">
                          {row.semester}학기
                        </Badge>
                      </td>
                      <td className={`${cellClass} text-right`}>{row.school_days}일</td>
                      <td className={`${cellClass} text-right font-mono text-mono-sm`}>
                        {formatTriple(
                          row.absence_illness,
                          row.absence_unexcused,
                          row.absence_other,
                        )}
                      </td>
                      <td className={`${cellClass} text-right font-mono text-mono-sm`}>
                        {formatTriple(row.tardy_illness, row.tardy_unexcused, row.tardy_other)}
                      </td>
                      <td className={`${cellClass} text-right font-mono text-mono-sm`}>
                        {formatTriple(
                          row.early_leave_illness,
                          row.early_leave_unexcused,
                          row.early_leave_other,
                        )}
                      </td>
                      <td className={`${cellClass} text-right font-mono text-mono-sm`}>
                        {formatTriple(row.result_illness, row.result_unexcused, row.result_other)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Card>
  );
}

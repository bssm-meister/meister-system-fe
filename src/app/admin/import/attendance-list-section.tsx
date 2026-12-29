"use client";

import { useCallback, useEffect, useState } from "react";
import { ErrorNotice } from "@/components/ui/error-notice";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { EmptyCard, ListCard } from "@/components/ui/list-card";
import { EmptyRow } from "@/components/ui/table-rows";
import { ApiError, neisExcelApi, useAcademicYear } from "@/lib/api";
import type { AttendanceRecordView } from "@/lib/api/endpoints/neis-excel";
import { useLatestRequest } from "@/lib/hooks/use-latest-request";

const cellClass = "px-gutter-sm py-gutter-sm whitespace-nowrap";
const headClass = `${cellClass} font-label text-label-md text-on-surface-variant`;
const filterClass =
  "w-full min-w-0 min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-label text-label-md text-on-surface tabular-nums focus:outline-hidden focus:ring-2 focus:ring-primary/40";

function formatTriple(illness: number, unexcused: number, other: number): string {
  return `${illness} / ${unexcused} / ${other}`;
}

function formatSeat(row: AttendanceRecordView): string {
  return `${row.grade}${row.class_no}${String(row.number).padStart(2, "0")}`;
}

const emptyMessage =
  "조건에 맞는 출결 기록이 없습니다. 위의 출결상황에서 파일을 올리면 여기에 나타납니다.";

const filters = [
  { key: "grade", label: "학년", all: "전체 학년", unit: "학년", count: 3 },
  { key: "classNo", label: "반", all: "전체 반", unit: "반", count: 4 },
  { key: "semester", label: "학기", all: "전체 학기", unit: "학기", count: 2 },
] as const;

/** 저장된 출결 기록. 조회를 한 번 누른 뒤에는 조건이나 학년도를 바꾸면 바로 다시 불러온다. */
export function AttendanceListSection({
  version,
}: {
  /** 출결 파일을 새로 저장할 때마다 바뀌는 값 */
  version: number;
}) {
  const { year } = useAcademicYear();
  const begin = useLatestRequest();

  const [query, setQuery] = useState({ grade: "", classNo: "", semester: "" });
  const [isRequested, setIsRequested] = useState(false);
  const [rows, setRows] = useState<AttendanceRecordView[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isLoading = isRequested && rows === null && error === null;

  const loadAttendance = useCallback(async () => {
    const isCurrent = begin();
    setRows(null);
    setError(null);
    try {
      const res = await neisExcelApi.listAttendance({
        year,
        grade: query.grade ? Number(query.grade) : undefined,
        class_no: query.classNo ? Number(query.classNo) : undefined,
        semester: query.semester === "1" ? 1 : query.semester === "2" ? 2 : undefined,
      });
      if (isCurrent()) setRows(res);
    } catch (err) {
      if (!isCurrent()) return;
      setError(err instanceof ApiError ? err.message : "출결 기록을 불러오지 못했습니다.");
    }
  }, [begin, query, year]);

  useEffect(() => {
    if (!isRequested) return;
    const timer = window.setTimeout(() => void loadAttendance(), 0);
    return () => window.clearTimeout(timer);
  }, [isRequested, loadAttendance, version]);

  return (
    <Card aria-label="저장된 출결 기록" className="min-w-0 gap-gutter-md">
      <CardHeader title={`${year}학년도 출결 기록`}>
        {rows ? (
          <span className="font-label text-label-md text-on-surface-variant tabular-nums">
            총 {rows.length}건
          </span>
        ) : null}
      </CardHeader>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (isRequested) void loadAttendance();
          else setIsRequested(true);
        }}
        className="flex flex-wrap items-end gap-gutter-xs lg:gap-gutter-sm"
      >
        {filters.map(({ key, label, all, unit, count }) => (
          <label
            key={key}
            className="flex flex-col gap-1 min-w-0 max-sm:flex-1 font-label text-label-sm text-on-surface-variant"
          >
            {label}
            <select
              value={query[key]}
              onChange={(event) =>
                setQuery((prev) => ({ ...prev, [key]: event.target.value }))
              }
              className={filterClass}
            >
              <option value="">{all}</option>
              {Array.from({ length: count }, (_, index) => (
                <option key={index} value={String(index + 1)}>
                  {index + 1}
                  {unit}
                </option>
              ))}
            </select>
          </label>
        ))}

        <Button
          type="submit"
          variant="primary"
          size="compact"
          disabled={isLoading}
          className="gap-gutter-xs max-sm:w-full"
        >
          <Icon name="search" className="text-[18px]" />
          {isLoading ? "조회하는 중..." : "조회"}
        </Button>
      </form>

      {error ? (
        <ErrorNotice onRetry={() => void loadAttendance()}>{error}</ErrorNotice>
      ) : !isRequested ? (
        <EmptyCard>학년과 반을 고르고 &lsquo;조회&rsquo;를 누르면 출결 기록이 보입니다.</EmptyCard>
      ) : (
        <>
          <p className="font-body text-body-sm text-on-surface-variant">
            결석·지각·조퇴·결과는 질병 / 미인정 / 기타 순서의 횟수입니다.
          </p>
          <div className="flex flex-col gap-gutter-sm lg:hidden">
            {rows === null ? (
              <EmptyCard>출결 기록을 불러오는 중입니다...</EmptyCard>
            ) : rows.length === 0 ? (
              <EmptyCard>{emptyMessage}</EmptyCard>
            ) : (
              rows.map((row) => (
                <ListCard
                  key={row.attendance_id}
                  dense
                  title={`${formatSeat(row)} · ${row.student_name}`}
                  caption={
                    <span className="flex flex-col tabular-nums whitespace-normal">
                      <span>
                        {row.semester}학기 · 수업 {row.school_days}일
                      </span>
                      <span>
                        결석 {formatTriple(row.absence_illness, row.absence_unexcused, row.absence_other)}
                        {" · "}지각{" "}
                        {formatTriple(row.tardy_illness, row.tardy_unexcused, row.tardy_other)}
                      </span>
                      <span>
                        조퇴{" "}
                        {formatTriple(
                          row.early_leave_illness,
                          row.early_leave_unexcused,
                          row.early_leave_other,
                        )}
                        {" · "}결과{" "}
                        {formatTriple(row.result_illness, row.result_unexcused, row.result_other)}
                      </span>
                    </span>
                  }
                  trailing={
                    row.absence_unexcused > 0 ? (
                      <Badge tone="warning" size="sm" className="tabular-nums">
                        미인정 결석 {row.absence_unexcused}
                      </Badge>
                    ) : null
                  }
                />
              ))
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
                    결석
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
                {rows === null ? (
                  <EmptyRow colSpan={7}>출결 기록을 불러오는 중입니다...</EmptyRow>
                ) : rows.length === 0 ? (
                  <EmptyRow colSpan={7}>{emptyMessage}</EmptyRow>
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

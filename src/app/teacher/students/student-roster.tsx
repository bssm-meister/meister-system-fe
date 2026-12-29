"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePanelScroll } from "@/components/shell/use-panel-scroll";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { EmptyCard, ListCard } from "@/components/ui/list-card";
import { EmptyRow, SelectableRow } from "@/components/ui/table-rows";
import { ApiError, studentApi, teacherApi, useAcademicYear, useAuth, type PageMetadata } from "@/lib/api";
import type { CumulativeCertificationStatus } from "@/lib/api/endpoints/student";
import { cn } from "@/lib/cn";
import { certStatusTone, formatStudentCode, type ClassStudentRow } from "./students";

const columns = [
  { caption: "번호" },
  { caption: "이름" },
  { caption: "당해 총점" },
  { caption: "미심사" },
  { caption: "봉사" },
  { caption: "벌점" },
  { caption: "인증 상태" },
];

const PAGE_SIZE = 50;

const selectClass =
  "shrink-0 min-h-10 pl-gutter-sm lg:pl-gutter-md pr-gutter-xl py-gutter-xs rounded-sm lg:rounded-md border border-outline-variant lg:border-outline-variant/50 bg-surface-container-lowest font-label text-label-md lg:text-label-lg text-on-surface";

export function StudentRoster({ viewMode = "annual" }: { viewMode?: "annual" | "cumulative" }) {
  const { user } = useAuth();
  const { year } = useAcademicYear();
  const isHomeroom = user?.position === "정담임" || user?.position === "부담임";
  const [scope, setScope] = useState<"mine" | "all">(() => (isHomeroom ? "mine" : "all"));
  const [grade, setGrade] = useState<string>("");
  const [classNo, setClassNo] = useState<string>("");
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<PageMetadata | null>(null);
  const [students, setStudents] = useState<ClassStudentRow[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [cumulative, setCumulative] = useState<CumulativeCertificationStatus | null>(null);
  const [cumulativeLoading, setCumulativeLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fallbackAttemptedRef = useRef(false);
  const { panelRef, scrollToPanel } = usePanelScroll();

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await teacherApi.students({
        year,
        scope,
        ...(scope === "all" && grade ? { grade: Number(grade) } : {}),
        ...(scope === "all" && classNo ? { class_no: Number(classNo) } : {}),
        ...(status ? { cert_status: status } : {}),
        ...(query.trim() ? { search: query.trim() } : {}),
        page,
        size: PAGE_SIZE,
      });
      const rows = Array.isArray(res.data) ? (res.data as ClassStudentRow[]) : [];
      const nextMeta = (res.metadata as PageMetadata | null) ?? null;
      // 비담임 교사가 담당 반(mine)에서 빈 결과를 받으면 전체 학생(all)으로 자동 전환
      if (
        scope === "mine" &&
        !isHomeroom &&
        !status &&
        !query.trim() &&
        rows.length === 0 &&
        !fallbackAttemptedRef.current
      ) {
        fallbackAttemptedRef.current = true;
        setScope("all");
        setPage(1);
        return;
      }
      setStudents(rows);
      setMeta(nextMeta);
      setSelectedId((prev) =>
        prev && rows.some((row) => row.student_id === prev) ? prev : rows[0]?.student_id ?? null,
      );
    } catch (err) {
      if (
        scope === "mine" &&
        err instanceof ApiError &&
        err.status === 403 &&
        !fallbackAttemptedRef.current
      ) {
        fallbackAttemptedRef.current = true;
        setScope("all");
        setPage(1);
        return;
      }
      setError(err instanceof Error ? err.message : "학생 목록을 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }, [year, scope, isHomeroom, grade, classNo, status, query, page]);

  useEffect(() => {
    queueMicrotask(() => {
      void loadStudents();
    });
  }, [loadStudents]);

  const selected = students.find((student) => student.student_id === selectedId) ?? students[0] ?? null;

  useEffect(() => {
    if (viewMode !== "cumulative" || !selected?.student_id) return;
    let cancelled = false;
    const targetStudentId = selected.student_id;
    void (async () => {
      setCumulativeLoading(true);
      try {
        const res = await studentApi.cumulativeCertification(targetStudentId);
        if (!cancelled) setCumulative(res);
      } catch {
        if (!cancelled) setCumulative(null);
      } finally {
        if (!cancelled) setCumulativeLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [viewMode, selected?.student_id]);

  const matchedCumulative =
    cumulative && selected && cumulative.student_id === selected.student_id ? cumulative : null;
  const cumulativeScore =
    typeof matchedCumulative?.cumulative_score === "number"
      ? matchedCumulative.cumulative_score
      : typeof matchedCumulative?.total_score === "number"
        ? matchedCumulative.total_score
        : null;
  const cumulativeStatus =
    typeof matchedCumulative?.cert_status === "string"
      ? matchedCumulative.cert_status
      : typeof matchedCumulative?.status === "string"
        ? matchedCumulative.status
        : null;
  const cumulativeVolunteer =
    typeof (matchedCumulative?.volunteer_requirement as { completed_hours?: unknown } | undefined)
      ?.completed_hours === "number"
      ? ((matchedCumulative?.volunteer_requirement as { completed_hours: number }).completed_hours)
      : null;

  return (
    <div className="flex max-lg:flex-col lg:items-start gap-gutter-md">
      <div className="flex-1 min-w-0 flex flex-col gap-gutter-md lg:gap-gutter-sm">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex flex-wrap items-center gap-gutter-sm max-lg:w-full">
            {isHomeroom ? (
              <div
                role="group"
                aria-label="조회 범위"
                className="inline-flex items-center p-0.5 rounded-sm lg:rounded-md bg-surface-container-high border border-outline-variant/40 shrink-0"
              >
                {(
                  [
                    { value: "mine", label: "내 담당 반" },
                    { value: "all", label: "전체 학생" },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={scope === option.value}
                    onClick={() => {
                      fallbackAttemptedRef.current = true;
                      setScope(option.value);
                      setPage(1);
                      if (option.value === "mine") {
                        setGrade("");
                        setClassNo("");
                      }
                    }}
                    className={cn(
                      "px-gutter-sm min-h-9 rounded-sm font-label text-label-md transition-colors duration-state-change whitespace-nowrap",
                      scope === option.value
                        ? "bg-surface-container-lowest text-primary"
                        : "text-on-surface-variant hover:text-on-surface",
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            ) : null}
            {scope === "all" ? (
              <>
                <select
                  aria-label="학년 필터"
                  className={selectClass}
                  value={grade}
                  onChange={(event) => {
                    setGrade(event.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">전체 학년</option>
                  <option value="1">1학년</option>
                  <option value="2">2학년</option>
                  <option value="3">3학년</option>
                </select>
                <select
                  aria-label="반 필터"
                  className={selectClass}
                  value={classNo}
                  onChange={(event) => {
                    setClassNo(event.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">전체 반</option>
                  {[1, 2, 3, 4].map((no) => (
                    <option key={no} value={String(no)}>
                      {no}반
                    </option>
                  ))}
                </select>
              </>
            ) : null}
            <select
              aria-label="인증 상태 필터"
              className={selectClass}
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
            >
              <option value="">인증 상태 전체</option>
              <option value="달성">달성</option>
              <option value="검토중">검토중</option>
              <option value="심사진행중">심사진행중</option>
              <option value="미달성">미달성</option>
            </select>
            <div className="relative max-lg:flex-1 min-w-0 lg:w-56">
              <Icon
                name="search"
                className="text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
              />
              <input
                type="search"
                placeholder="학생 이름 검색"
                aria-label="학생 이름 검색"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                className="w-full min-h-10 pl-9 pr-gutter-sm py-gutter-xs rounded-sm lg:rounded-md border border-outline-variant lg:border-outline-variant/50 bg-surface-container-lowest font-body text-body-md text-on-surface placeholder:text-on-surface-variant"
              />
            </div>
          </div>
          <span
            aria-live="polite"
            className="font-label text-label-md text-on-surface-variant tabular-nums max-lg:sr-only"
          >
            총 {meta?.total_elements ?? students.length}명
            {students.length > 0
              ? ` · ${(page - 1) * PAGE_SIZE + 1}–${(page - 1) * PAGE_SIZE + students.length}명`
              : ""}
          </span>
        </div>

        {error ? (
          <div
            role="alert"
            className="rounded-md bg-error-container text-error p-gutter-md font-body text-body-sm"
          >
            {error}
          </div>
        ) : null}

        <div className="flex flex-col gap-gutter-sm lg:hidden">
          {students.map((student) => (
            <ListCard
              key={student.student_id}
              dense
              title={`${student.name} ${formatStudentCode(student.grade, student.class_no, student.number)}`}
              caption={`당해 ${student.total_score}점 · 봉사 ${student.volunteer_hours}h · 벌점 ${student.net_demerit}`}
              trailing={
                <Badge tone={certStatusTone(student.cert_status)} size="sm">
                  {student.cert_status}
                </Badge>
              }
              selected={student.student_id === selected?.student_id}
              onSelect={() => {
                setSelectedId(student.student_id);
                scrollToPanel();
              }}
            />
          ))}
          {!loading && students.length === 0 ? (
            <EmptyCard>조건에 맞는 학생이 없습니다.</EmptyCard>
          ) : null}
        </div>

        <div className="bg-surface-container-lowest rounded-lg overflow-hidden max-lg:hidden">
          <table className="w-full border-collapse text-left">
            <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
              <tr>
                {columns.map((item) => (
                  <th
                    key={item.caption}
                    scope="col"
                    className="px-gutter-sm py-gutter-sm font-label text-label-md text-on-surface-variant whitespace-nowrap"
                  >
                    {item.caption}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {loading ? (
                <EmptyRow colSpan={7}>학생 목록을 불러오는 중...</EmptyRow>
              ) : students.length === 0 ? (
                <EmptyRow colSpan={7}>조건에 맞는 학생이 없습니다.</EmptyRow>
              ) : (
                students.map((item) => (
                  <SelectableRow
                    key={item.student_id}
                    selected={item.student_id === selected?.student_id}
                    selectedClassName="bg-primary-soft/60 hover:bg-primary-soft/80"
                    onSelect={() => setSelectedId(item.student_id)}
                  >
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap tabular-nums">
                      {formatStudentCode(item.grade, item.class_no, item.number)}
                    </td>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap font-title text-title-md text-on-surface">
                      {item.name}
                    </td>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap tabular-nums">
                      {item.total_score}
                    </td>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap tabular-nums">
                      {item.pending_submissions}건
                    </td>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap tabular-nums">
                      {item.volunteer_hours}h
                    </td>
                    <td
                      className={cn(
                        "px-gutter-sm py-gutter-sm whitespace-nowrap tabular-nums",
                        item.net_demerit >= 20
                          ? "text-error"
                          : item.net_demerit >= 10
                            ? "text-warning"
                            : "text-on-surface-variant",
                      )}
                    >
                      {item.net_demerit}
                    </td>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <Badge tone={certStatusTone(item.cert_status)}>{item.cert_status}</Badge>
                    </td>
                  </SelectableRow>
                ))
              )}
            </tbody>
          </table>
        </div>

        {(meta?.total_pages ?? 1) > 1 ? (
          <nav
            aria-label="학생 목록 페이지 이동"
            className="flex items-center justify-between gap-gutter-sm pt-gutter-xs"
          >
            <Button
              type="button"
              variant="secondary"
              size="compact"
              disabled={!meta?.has_prev || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              이전
            </Button>
            <span className="font-label text-label-md text-on-surface-variant tabular-nums">
              {meta?.page ?? page} / {meta?.total_pages ?? 1} 페이지 (50명 단위)
            </span>
            <Button
              type="button"
              variant="secondary"
              size="compact"
              disabled={!meta?.has_next || loading}
              onClick={() => setPage((p) => p + 1)}
            >
              다음
            </Button>
          </nav>
        ) : null}
      </div>

      {selected ? (
        <aside
          ref={panelRef}
          aria-label="선택한 학생 상세"
          className="lg:w-[300px] xl:w-[340px] lg:shrink-0 bg-surface-container-lowest rounded-md lg:rounded-lg border border-outline-variant/60 lg:border-0 p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-sm lg:gap-gutter-md"
        >
          <div className="flex items-start justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-md text-on-surface">{selected.name}</h2>
              <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                {selected.grade}학년 {selected.class_no}반 {selected.number}번
              </span>
            </div>
            <Badge tone={certStatusTone(viewMode === "cumulative" && cumulativeStatus ? cumulativeStatus : selected.cert_status)}>
              {viewMode === "cumulative" && cumulativeStatus ? cumulativeStatus : selected.cert_status}
            </Badge>
          </div>
          <div className="bg-surface-container-low rounded-md p-gutter-md flex items-baseline justify-between gap-gutter-sm">
            <span className="font-title text-title-md text-on-surface-variant">
              {viewMode === "cumulative" ? "3년 누적 총점" : "당해 총점"}
            </span>
            <span className="font-headline text-headline-lg text-on-surface tabular-nums">
              {viewMode === "cumulative"
                ? cumulativeLoading
                  ? "…"
                  : `${cumulativeScore ?? selected.total_score}점`
                : `${selected.total_score}점`}
            </span>
          </div>
          <dl className="flex flex-col gap-gutter-xs divide-y divide-outline-variant/30">
            <div className="py-gutter-xs flex justify-between">
              <dt className="font-body text-body-md text-on-surface-variant">미심사 증빙</dt>
              <dd className="font-title text-title-md tabular-nums">
                {selected.pending_submissions}건
              </dd>
            </div>
            <div className="py-gutter-xs flex justify-between">
              <dt className="font-body text-body-md text-on-surface-variant">
                {viewMode === "cumulative" ? "누적 봉사시간" : "봉사시간"}
              </dt>
              <dd className="font-title text-title-md tabular-nums">
                {viewMode === "cumulative" && cumulativeVolunteer !== null
                  ? cumulativeVolunteer
                  : selected.volunteer_hours}{" "}
                / 85h
              </dd>
            </div>
            <div className="py-gutter-xs flex justify-between">
              <dt className="font-body text-body-md text-on-surface-variant">순수 벌점</dt>
              <dd className="font-title text-title-md tabular-nums">{selected.net_demerit}점</dd>
            </div>
          </dl>
          <Link
            href={`/teacher/students/${selected.student_id}`}
            className={buttonClass({
              variant: "neutral",
              size: "md",
              className: "w-full",
            })}
          >
            상세 보기
          </Link>
        </aside>
      ) : null}
    </div>
  );
}

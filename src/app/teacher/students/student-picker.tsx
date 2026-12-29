"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ErrorNotice } from "@/components/ui/error-notice";
import { Icon } from "@/components/ui/icon";
import { ApiError, useAcademicYear } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useLatestRequest } from "@/lib/hooks/use-latest-request";
import { filterSelectClass } from "./class-filter";
import {
  STUDENT_PICKER_PAGE_SIZE,
  filterStudentOptions,
  getClassOptionsForGrade,
  loadStudentPickerServerPage,
  mergeUniqueStudents,
  sliceStudentPage,
  type PickerStudentOption,
  type StudentOption,
} from "./students";
import type { StudentDirectory } from "./use-student-directory";

export type StudentPickerProps = {
  directory: StudentDirectory;
  selected: StudentOption[];
  onChange: (students: StudentOption[]) => void;
  year?: number;
};

type ServerPagedState = {
  items: PickerStudentOption[];
  page: number;
  total: number | null;
  hasMore: boolean;
  isLoading: boolean;
  isLoadingMore: boolean;
  error: string | null;
};

const INITIAL_SERVER_STATE: ServerPagedState = {
  items: [],
  page: 1,
  total: null,
  hasMore: false,
  isLoading: false,
  isLoadingMore: false,
  error: null,
};

/** 전교생 가운데 학년·반 필터와 검색으로 찾아 여러 명을 고르는 입력 */
export function StudentPicker({
  directory,
  selected,
  onChange,
  year: yearProp,
}: StudentPickerProps) {
  const id = useId();
  const { year: contextYear, isReady: yearReady } = useAcademicYear();
  const begin = useLatestRequest();
  const listRef = useRef<HTMLDivElement>(null);

  const resolvedYear =
    yearProp ??
    (directory as StudentDirectory & { year?: number }).year ??
    (yearReady ? contextYear : 0);

  const [grade, setGrade] = useState<number | null>(null);
  const [classNo, setClassNo] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [fallbackPageState, setFallbackPageState] = useState<{ key: string; page: number }>({
    key: "",
    page: 1,
  });
  const [serverState, setServerState] = useState<ServerPagedState>(INITIAL_SERVER_STATE);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query), 150);
    return () => window.clearTimeout(timer);
  }, [query]);

  const filterKey = `${resolvedYear}|${grade ?? ""}|${classNo ?? ""}|${debouncedQuery.trim()}`;
  const fallbackFilterKey = `${resolvedYear}|${grade ?? ""}|${classNo ?? ""}|${query.trim()}`;
  const fallbackPage = fallbackPageState.key === fallbackFilterKey ? fallbackPageState.page : 1;

  const loadFirstPage = useCallback(async () => {
    if (resolvedYear <= 0) return;
    const isCurrent = begin();
    setServerState((prev) => ({
      ...prev,
      items: [],
      page: 1,
      total: null,
      hasMore: false,
      isLoading: true,
      isLoadingMore: false,
      error: null,
    }));
    try {
      const res = await loadStudentPickerServerPage({
        year: resolvedYear,
        grade,
        classNo,
        query: debouncedQuery,
        page: 1,
        size: STUDENT_PICKER_PAGE_SIZE,
      });
      if (!isCurrent()) return;
      setServerState({
        items: mergeUniqueStudents([], res.items),
        page: 1,
        total: res.total,
        hasMore: res.hasMore,
        isLoading: false,
        isLoadingMore: false,
        error: null,
      });
    } catch (err) {
      if (!isCurrent()) return;
      setServerState({
        items: [],
        page: 1,
        total: null,
        hasMore: false,
        isLoading: false,
        isLoadingMore: false,
        error: err instanceof ApiError ? err.message : "학생 목록을 불러오지 못했습니다.",
      });
    }
  }, [begin, classNo, debouncedQuery, grade, resolvedYear]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = 0;
    }
    if (resolvedYear > 0) {
      void Promise.resolve().then(loadFirstPage);
    }
  }, [filterKey, loadFirstPage, resolvedYear]);

  const useDirectoryFallback =
    resolvedYear <= 0 || (serverState.error !== null && directory.students.length > 0);

  const fallbackMatches = filterStudentOptions(directory.students, {
    grade,
    classNo,
    query,
  });
  const fallbackSlice = sliceStudentPage(fallbackMatches, fallbackPage, STUDENT_PICKER_PAGE_SIZE);

  const shown: StudentOption[] = useDirectoryFallback ? fallbackSlice.items : serverState.items;
  const totalCount = useDirectoryFallback ? fallbackSlice.total : serverState.total;
  const hasMore = useDirectoryFallback ? fallbackSlice.hasMore : serverState.hasMore;
  const isInitialLoading = useDirectoryFallback ? directory.isLoading : serverState.isLoading;
  const isLoadingMore = useDirectoryFallback ? false : serverState.isLoadingMore;
  const visibleError = useDirectoryFallback
    ? directory.error
    : serverState.error ?? (directory.students.length === 0 ? directory.error : null);

  const classOptions = getClassOptionsForGrade(
    [...directory.students, ...serverState.items],
    grade,
  );

  const loadMore = useCallback(async () => {
    if (useDirectoryFallback) {
      if (!fallbackSlice.hasMore) return;
      setFallbackPageState({ key: fallbackFilterKey, page: fallbackPage + 1 });
      return;
    }
    if (
      resolvedYear <= 0 ||
      serverState.isLoading ||
      serverState.isLoadingMore ||
      !serverState.hasMore
    ) {
      return;
    }

    const isCurrent = begin();
    const nextPage = serverState.page + 1;
    setServerState((prev) => ({ ...prev, isLoadingMore: true, error: null }));
    try {
      const res = await loadStudentPickerServerPage({
        year: resolvedYear,
        grade,
        classNo,
        query: debouncedQuery,
        page: nextPage,
        size: STUDENT_PICKER_PAGE_SIZE,
      });
      if (!isCurrent()) return;
      setServerState((prev) => {
        const merged = mergeUniqueStudents(prev.items, res.items);
        const addedNew = merged.length > prev.items.length;
        return {
          items: merged,
          page: nextPage,
          total: res.total ?? prev.total,
          hasMore: addedNew && res.hasMore,
          isLoading: false,
          isLoadingMore: false,
          error: null,
        };
      });
    } catch (err) {
      if (!isCurrent()) return;
      setServerState((prev) => ({
        ...prev,
        isLoadingMore: false,
        error: err instanceof ApiError ? err.message : "추가 학생을 불러오지 못했습니다.",
      }));
    }
  }, [
    begin,
    classNo,
    debouncedQuery,
    fallbackFilterKey,
    fallbackPage,
    fallbackSlice.hasMore,
    grade,
    resolvedYear,
    serverState.hasMore,
    serverState.isLoading,
    serverState.isLoadingMore,
    serverState.page,
    useDirectoryFallback,
  ]);

  const isSelected = (student: StudentOption) =>
    selected.some((item) => item.student_id === student.student_id);

  function toggle({ student_id, name, code }: StudentOption) {
    onChange(
      isSelected({ student_id, name, code })
        ? selected.filter((item) => item.student_id !== student_id)
        : [...selected, { student_id, name, code }],
    );
  }

  function handleGradeChange(nextGrade: number | null) {
    setGrade(nextGrade);
    setClassNo((prevClassNo) => {
      if (prevClassNo === null || nextGrade === null) return null;
      const nextClasses = getClassOptionsForGrade(
        [...directory.students, ...serverState.items],
        nextGrade,
      );
      return nextClasses.includes(prevClassNo) ? prevClassNo : null;
    });
  }

  function handleScroll(event: React.UIEvent<HTMLDivElement>) {
    const el = event.currentTarget;
    if (el.scrollHeight - el.scrollTop - el.clientHeight <= 24) {
      void loadMore();
    }
  }

  return (
    <div role="group" aria-labelledby={`${id}-label`} className="flex flex-col gap-gutter-xs">
      <span
        id={`${id}-label`}
        aria-live="polite"
        className="font-label text-label-md text-on-surface tabular-nums"
      >
        대상 학생 {selected.length > 0 ? `${selected.length}명` : "(필수)"}
      </span>
      {selected.length > 0 ? (
        <div className="flex flex-wrap items-center gap-gutter-xs max-h-32 overflow-y-auto">
          {selected.map((student) => (
            <button
              key={student.student_id}
              type="button"
              aria-label={`${student.name} ${student.code} 선택 해제`}
              onClick={() => toggle(student)}
              className="inline-flex items-center gap-gutter-xs px-gutter-sm min-h-9 rounded-full bg-primary-soft text-primary font-label text-label-md tabular-nums whitespace-nowrap hover:bg-primary/15 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
            >
              {student.name} {student.code}
              <Icon name="close" className="text-[14px]" />
            </button>
          ))}
        </div>
      ) : null}
      {visibleError ? (
        <ErrorNotice onRetry={useDirectoryFallback ? directory.reload : () => void loadFirstPage()}>
          {visibleError}
        </ErrorNotice>
      ) : null}
      <div className="grid grid-cols-2 gap-gutter-xs">
        <select
          aria-label="학년 필터"
          value={grade ?? ""}
          onChange={(event) =>
            handleGradeChange(event.target.value ? Number(event.target.value) : null)
          }
          className={cn(filterSelectClass, "w-full min-w-0")}
        >
          <option value="">전체 학년</option>
          <option value={1}>1학년</option>
          <option value={2}>2학년</option>
          <option value={3}>3학년</option>
        </select>
        <select
          aria-label="반 필터"
          value={classNo ?? ""}
          onChange={(event) =>
            setClassNo(event.target.value ? Number(event.target.value) : null)
          }
          className={cn(filterSelectClass, "w-full min-w-0")}
        >
          <option value="">전체 반</option>
          {classOptions.map((c) => (
            <option key={c} value={c}>
              {c}반
            </option>
          ))}
        </select>
      </div>
      <div className="relative">
        <Icon
          name="search"
          className="text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
        />
        <input
          type="search"
          aria-label="대상 학생 검색"
          placeholder="이름 또는 학번 검색"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            // Enter가 바깥 폼을 제출하지 않게 한다. 한 명만 남았으면 그 학생을 고른다.
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
            event.preventDefault();
            if (shown.length === 1 && !isSelected(shown[0])) toggle(shown[0]);
          }}
          className="w-full min-h-10 pl-10 pr-gutter-sm py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </div>
      <div
        ref={listRef}
        onScroll={handleScroll}
        className="max-h-52 overflow-y-auto rounded-md border border-outline-variant/50 bg-surface-container-lowest divide-y divide-outline-variant/30"
      >
        {isInitialLoading ? (
          <p className="px-gutter-sm py-gutter-sm font-body text-body-sm text-on-surface-variant">
            학생 명단을 불러오는 중...
          </p>
        ) : shown.length === 0 ? (
          <p className="px-gutter-sm py-gutter-sm font-body text-body-sm text-on-surface-variant">
            {visibleError
              ? "명단을 다시 불러오면 학생을 고를 수 있습니다."
              : query.trim() || grade !== null || classNo !== null
                ? "조건에 맞는 학생이 없습니다."
                : "이 학년도에 등록된 학생이 없습니다."}
          </p>
        ) : (
          shown.map((student) => {
            const active = isSelected(student);
            return (
              <button
                key={student.student_id}
                type="button"
                aria-pressed={active}
                onClick={() => toggle(student)}
                className={cn(
                  "w-full px-gutter-sm min-h-10 flex items-center justify-between gap-gutter-sm text-left font-body text-body-sm transition-colors duration-state-change",
                  "focus-visible:outline-2 focus-visible:-outline-offset-2 outline-primary",
                  active
                    ? "bg-primary-soft/60 text-primary"
                    : "text-on-surface hover:bg-surface-container-low",
                )}
              >
                <span className="truncate tabular-nums">
                  {student.name} {student.code}
                </span>
                <Icon name={active ? "check" : "add"} className="text-[16px] text-primary shrink-0" />
              </button>
            );
          })
        )}
      </div>
      {!isInitialLoading && (shown.length > 0 || hasMore) ? (
        <div className="flex items-center justify-between gap-gutter-sm">
          <span
            aria-live="polite"
            className="font-body text-body-sm text-on-surface-variant tabular-nums"
          >
            {totalCount !== null
              ? `총 ${totalCount}명 중 ${shown.length}명 표시`
              : `${shown.length}명 표시`}
          </span>
          {hasMore ? (
            <Button
              type="button"
              variant="text"
              size="compact"
              label="md"
              disabled={isLoadingMore}
              onClick={() => void loadMore()}
            >
              {isLoadingMore ? "불러오는 중..." : "더 불러오기"}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

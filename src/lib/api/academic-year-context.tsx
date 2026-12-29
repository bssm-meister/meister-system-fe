"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  clearSelectedYear,
  pickCurrentYear,
  readSelectedYear,
  schoolYearOf,
  writeSelectedYear,
} from "@/lib/academic-year";
import { useLatestRequest } from "@/lib/hooks/use-latest-request";
import { onSessionEnd } from "@/lib/session-cleanup";
import { useAuth } from "./auth-store";
import { criteriaApi } from "./endpoints/criteria";
import type { YearView } from "./types";

// 로그아웃하면 다음 사람이 앞사람이 보던 학년도로 시작하지 않게 한다.
onSessionEnd(clearSelectedYear);

export type AcademicYearContextValue = {
  year: number;
  setYear: (year: number) => void;
  years: number[];
  yearItems: YearView[];
  /** 올해 학년도. 학년도 목록을 받지 못했으면 null */
  currentYear: number | null;
  /** 올해보다 앞선 학년도를 골랐는지 */
  isPastYear: boolean;
  isLoading: boolean;
  /** 이 사용자의 학년도가 정해졌는지. 정해지기 전에는 year를 요청에 쓰면 안 된다. */
  isReady: boolean;
  refreshYears: () => Promise<void>;
};

const AcademicYearContext = createContext<AcademicYearContextValue | null>(null);

export function useAcademicYear(): AcademicYearContextValue {
  const ctx = useContext(AcademicYearContext);
  if (!ctx) throw new Error("useAcademicYear는 AcademicYearProvider 안에서만 쓸 수 있습니다.");
  return ctx;
}

export function AcademicYearProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const begin = useLatestRequest();
  const [year, setYearState] = useState<number>(0);
  const [yearItems, setYearItems] = useState<YearView[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [readyFor, setReadyFor] = useState<string | null>(null);

  const userId = user && !user.must_change_password ? (user.uuid ?? user.id) : null;
  const canFetch = userId !== null;

  // 사용자가 바뀌면 앞사람의 학년도로 요청이 나가지 않게 처음 상태로 되돌린다.
  if (readyFor !== null && readyFor !== userId) {
    setReadyFor(null);
    setYearState(0);
    setYearItems([]);
  }

  const setYear = useCallback(
    (nextYear: number) => {
      setYearState(nextYear);
      if (userId !== null) writeSelectedYear(userId, nextYear);
    },
    [userId],
  );

  const refreshYears = useCallback(async () => {
    if (userId === null) return;
    const isCurrent = begin();
    setIsLoading(true);
    const stored = readSelectedYear(userId);
    try {
      const items = await criteriaApi.listYears().catch(async () => {
        // 학년도 목록을 볼 수 없는 계정은 코드북의 연도만 쓴다. 어느 해가 운영 중인지는 알 수 없다.
        const codebook = await criteriaApi.codebook();
        return (codebook.years ?? []).map(
          (item): YearView => ({
            year: item,
            status: "CLOSED",
            is_activated: false,
            created_at: null,
          }),
        );
      });

      if (!isCurrent()) return;

      const sorted = [...items].sort((a, b) => b.year - a.year);
      setYearItems(sorted);
      setYearState(
        stored && sorted.some((item) => item.year === stored)
          ? stored
          : pickCurrentYear(sorted, schoolYearOf(new Date())),
      );
    } catch {
      if (!isCurrent()) return;
      setYearState((prev) => prev || stored || schoolYearOf(new Date()));
    } finally {
      if (isCurrent()) {
        setIsLoading(false);
        setReadyFor(userId);
      }
    }
  }, [begin, userId]);

  useEffect(() => {
    if (userId === null) return;
    void Promise.resolve().then(refreshYears);
  }, [userId, refreshYears]);

  const isReady = canFetch && readyFor === userId;

  const effectiveYearItems = useMemo(
    () => (canFetch ? yearItems : []),
    [canFetch, yearItems],
  );

  const years = useMemo(() => {
    if (effectiveYearItems.length > 0) return effectiveYearItems.map((item) => item.year);
    return [year];
  }, [effectiveYearItems, year]);

  const currentYear = useMemo(
    () =>
      effectiveYearItems.length > 0
        ? pickCurrentYear(effectiveYearItems, schoolYearOf(new Date()))
        : null,
    [effectiveYearItems],
  );

  const value = useMemo<AcademicYearContextValue>(
    () => ({
      year,
      setYear,
      years,
      yearItems: effectiveYearItems,
      currentYear,
      isPastYear: currentYear !== null && year < currentYear,
      isLoading,
      isReady,
      refreshYears,
    }),
    [year, setYear, years, effectiveYearItems, currentYear, isLoading, isReady, refreshYears],
  );

  return <AcademicYearContext value={value}>{children}</AcademicYearContext>;
}

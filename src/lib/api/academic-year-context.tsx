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
  fallbackSchoolYear,
  resolveAcademicYearSelection,
} from "./academic-year-selection";
import { useAuth } from "./auth-store";
import { criteriaApi } from "./endpoints/criteria";
import type { YearView } from "./types";

const YEAR_STORAGE_PREFIX = "meister_selected_year:";

function readStoredYear(userId: string): number | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(`${YEAR_STORAGE_PREFIX}${userId}`);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isInteger(parsed) && parsed >= 1000 && parsed <= 9998 ? parsed : null;
  } catch {
    return null;
  }
}

function writeStoredYear(userId: string, year: number) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(`${YEAR_STORAGE_PREFIX}${userId}`, String(year));
  } catch {
    // 무시
  }
}

export type AcademicYearContextValue = {
  year: number;
  setYear: (year: number) => void;
  years: number[];
  yearItems: YearView[];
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
  const [year, setYearState] = useState<number>(0);
  const [yearItems, setYearItems] = useState<YearView[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [readyFor, setReadyFor] = useState<string | null>(null);

  const userId = user && !user.must_change_password ? (user.uuid ?? user.id) : null;
  const userRole = user?.role ?? null;
  const canFetch = userId !== null;

  const setYear = useCallback(
    (nextYear: number) => {
      setYearState(nextYear);
      if (userId) writeStoredYear(userId, nextYear);
    },
    [userId],
  );

  const refreshYears = useCallback(async () => {
    if (userId === null) return;
    setIsLoading(true);
    const stored = readStoredYear(userId);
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

      const { visibleItems, selectedYear } = resolveAcademicYearSelection(items, stored, userRole);
      setYearItems(visibleItems);
      setYearState(selectedYear);
    } catch {
      setYearState((prev) => prev || stored || fallbackSchoolYear());
    } finally {
      setIsLoading(false);
      setReadyFor(userId);
    }
  }, [userId, userRole]);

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

  const value = useMemo<AcademicYearContextValue>(
    () => ({ year, setYear, years, yearItems: effectiveYearItems, isLoading, isReady, refreshYears }),
    [year, setYear, years, effectiveYearItems, isLoading, isReady, refreshYears],
  );

  return <AcademicYearContext value={value}>{children}</AcademicYearContext>;
}

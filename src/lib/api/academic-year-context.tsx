"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth } from "./auth-store";
import { criteriaApi } from "./endpoints/criteria";
import type { YearView } from "./types";

const YEAR_STORAGE_KEY = "meister_selected_year";
const DEFAULT_YEAR = 2026;

function readStoredYear(): number | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(YEAR_STORAGE_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isInteger(parsed) && parsed >= 1000 && parsed <= 9998 ? parsed : null;
  } catch {
    return null;
  }
}

function writeStoredYear(year: number) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(YEAR_STORAGE_KEY, String(year));
  } catch {
    // 무시
  }
}

function fallbackCurrentYear(): number {
  const kstYear = Number(
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric" }).format(
      new Date(),
    ),
  );
  return Number.isInteger(kstYear) ? kstYear : new Date().getFullYear();
}

export type AcademicYearContextValue = {
  year: number;
  setYear: (year: number) => void;
  years: number[];
  yearItems: YearView[];
  isLoading: boolean;
  refreshYears: () => Promise<void>;
};

const AcademicYearContext = createContext<AcademicYearContextValue | null>(null);

export function useAcademicYear(): AcademicYearContextValue {
  const ctx = useContext(AcademicYearContext);
  if (!ctx) throw new Error("useAcademicYear는 AcademicYearProvider 안에서만 쓸 수 있습니다.");
  return ctx;
}

export function AcademicYearProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuth();
  const [year, setYearState] = useState<number>(DEFAULT_YEAR);
  const [yearItems, setYearItems] = useState<YearView[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const setYear = useCallback((nextYear: number) => {
    setYearState(nextYear);
    writeStoredYear(nextYear);
  }, []);

  const refreshYears = useCallback(async () => {
    if (!isAuthenticated || user?.must_change_password) return;
    setIsLoading(true);
    try {
      let items: YearView[] = [];
      try {
        items = await criteriaApi.listYears();
      } catch {
        const codebook = await criteriaApi.codebook();
        items = (codebook.years ?? []).map((y, idx) => ({
          year: y,
          status: idx === 0 ? "ACTIVE" : "CLOSED",
          is_activated: idx === 0,
          created_at: null,
        }));
      }

      const sorted = [...items].sort((a, b) => b.year - a.year);
      setYearItems(sorted);

      const available = sorted.map((item) => item.year);
      if (available.length > 0) {
        const stored = readStoredYear();
        if (stored && available.includes(stored)) {
          setYearState(stored);
        } else {
          const active = sorted.find((item) => item.status === "ACTIVE" || item.is_activated);
          const next = active?.year ?? available[0];
          setYearState(next);
          writeStoredYear(next);
        }
      } else {
        setYearState(fallbackCurrentYear());
      }
    } catch {
      // 기본 학년도 유지
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, user?.must_change_password]);

  const canFetch = isAuthenticated && !user?.must_change_password;

  useEffect(() => {
    if (!canFetch) return;
    let cancelled = false;
    void (async () => {
      if (cancelled) return;
      await refreshYears();
    })();
    return () => {
      cancelled = true;
    };
  }, [canFetch, refreshYears]);

  const effectiveYearItems = useMemo(
    () => (canFetch ? yearItems : []),
    [canFetch, yearItems],
  );

  const years = useMemo(() => {
    if (effectiveYearItems.length > 0) return effectiveYearItems.map((item) => item.year);
    return [year];
  }, [effectiveYearItems, year]);

  const value = useMemo<AcademicYearContextValue>(
    () => ({ year, setYear, years, yearItems: effectiveYearItems, isLoading, refreshYears }),
    [year, setYear, years, effectiveYearItems, isLoading, refreshYears],
  );

  return <AcademicYearContext value={value}>{children}</AcademicYearContext>;
}

"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { BatchImportResult, IssuedCredential } from "@/lib/api/endpoints/admin";

export type RosterKind = "student" | "teacher";

export type RosterResult = {
  id: number;
  kind: RosterKind;
  title: string;
  counts: BatchImportResult;
  credentials: IssuedCredential[];
  isDownloaded: boolean;
};

type RosterResultsValue = [
  RosterResult[],
  React.Dispatch<React.SetStateAction<RosterResult[]>>,
];

const RosterResultsContext = createContext<RosterResultsValue | null>(null);

/**
 * 명단을 올려 발급된 초기 비밀번호를 갖고 있는다. 서버에서 다시 받을 수 없으므로
 * 관리자 레이아웃에 두어 다른 메뉴에 다녀와도 남게 한다. 로그아웃하면 레이아웃과 함께 사라진다.
 */
export function RosterResultsProvider({ children }: { children: React.ReactNode }) {
  const value = useState<RosterResult[]>([]);
  const hasUnsavedPasswords = value[0].some(
    (result) => result.credentials.length > 0 && !result.isDownloaded,
  );

  // 창을 닫거나 새로고침하기 전에 한 번 묻는다.
  useEffect(() => {
    if (!hasUnsavedPasswords) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasUnsavedPasswords]);

  return <RosterResultsContext value={value}>{children}</RosterResultsContext>;
}

export function useRosterResults(): RosterResultsValue {
  const value = useContext(RosterResultsContext);
  if (!value) throw new Error("RosterResultsProvider 안에서만 쓸 수 있습니다.");
  return value;
}

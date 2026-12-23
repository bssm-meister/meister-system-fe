"use client";

import { useState } from "react";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { EmptyRow } from "@/components/ui/table-rows";
import { cn } from "@/lib/cn";

const kindTabs = [
  { label: "전체" },
  { label: "SYSTEM" },
  { label: "SUBMISSIONS" },
  { label: "MERITS" },
  { label: "봉사시간" },
  { label: "진급" },
];

const columns = [
  { caption: "시각" },
  { caption: "종류" },
  { caption: "사용자" },
  { caption: "동작" },
  { caption: "대상" },
  { caption: "IP" },
];

const rows: Array<{
  time: string;
  kind: string;
  kindClass: string;
  user: string;
  action: string;
  actionClass?: string;
  target: string;
  targetClass?: string;
  ip: string;
}> = [
  {
    time: "2026.11.25 08:40:02",
    kind: "MERITS",
    kindClass: "bg-error-container text-on-error-container",
    user: "박지훈",
    action: "벌점 부여 −3",
    actionClass: "tabular-nums",
    target: "김민준",
    ip: "10.24.12.41",
  },
  {
    time: "2026.11.23 19:44:07",
    kind: "MERITS",
    kindClass: "bg-error-container text-on-error-container",
    user: "이서연",
    action: "상점 부여 +3",
    actionClass: "tabular-nums",
    target: "한소희",
    ip: "10.24.12.18",
  },
  {
    time: "2026.11.23 09:05:16",
    kind: "SUBMISSIONS",
    kindClass: "bg-primary-soft text-primary",
    user: "이서연",
    action: "이의신청 인용 · 15점",
    actionClass: "tabular-nums",
    target: "김서연",
    ip: "10.24.12.18",
  },
  {
    time: "2026.11.22 16:30:11",
    kind: "SYSTEM",
    kindClass: "bg-serenity/30 text-on-serenity",
    user: "관리자",
    action: "전교생 점수 재계산",
    target: "2026 학년도 (284명)",
    targetClass: "tabular-nums",
    ip: "10.24.10.2",
  },
  {
    time: "2026.11.21 14:18:45",
    kind: "봉사시간",
    kindClass: "bg-success-container text-on-success-container",
    user: "이서연",
    action: "봉사활동 승인 4h",
    actionClass: "tabular-nums",
    target: "김민준",
    ip: "10.24.12.18",
  },
  {
    time: "2026.11.20 11:02:39",
    kind: "진급",
    kindClass: "bg-info-container text-on-info-container",
    user: "관리자",
    action: "변동자 검수 저장",
    target: "2027 학적 매칭",
    targetClass: "tabular-nums",
    ip: "10.24.10.2",
  },
];

function roleOf(user: string) {
  return user === "관리자" ? "관리자" : "교사";
}

export function AuditLog({ aside }: { aside: React.ReactNode }) {
  const [tab, setTab] = useState(0);
  const [user, setUser] = useState("");
  const [role, setRole] = useState("");
  const visibleRows = rows.filter(
    (row) =>
      (tab === 0 || row.kind === kindTabs[tab].label) &&
      (!user || row.user === user) &&
      (!role || roleOf(row.user) === role),
  );

  return (
    <>
      <div className="flex flex-col gap-gutter-sm">
        <nav
          aria-label="경로"
          className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant"
        >
          <span>관리자</span>
          <span aria-hidden="true">›</span>
          <span className="text-on-surface">감사 로그</span>
        </nav>
        <div className="flex flex-wrap items-center gap-gutter-md">
          <h1 className="font-headline text-headline-lg text-on-surface">감사 로그</h1>
          <SegmentedTabs label="감사 로그 종류" size="sm" items={kindTabs} onChange={setTab} />
        </div>
      </div>
      <div className="flex items-start gap-gutter-md">
        <div className="flex-1 min-w-0 flex flex-col gap-gutter-sm">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <select
              aria-label="기간 필터"
              className="min-h-10 pl-gutter-md pr-gutter-xl py-gutter-xs rounded-md border border-outline-variant/50 bg-surface-container-lowest font-label text-label-lg text-on-surface tabular-nums focus:outline-hidden focus:ring-2 focus:ring-primary/40"
              defaultValue="기간 2026.11.01 – 11.25"
            >
              <option>기간 2026.11.01 – 11.25</option>
              <option>최근 7일</option>
              <option>2026학년도 전체</option>
            </select>
            <select
              aria-label="사용자 필터"
              className="min-h-10 pl-gutter-md pr-gutter-xl py-gutter-xs rounded-md border border-outline-variant/50 bg-surface-container-lowest font-label text-label-lg text-on-surface focus:outline-hidden focus:ring-2 focus:ring-primary/40"
              value={user}
              onChange={(event) => setUser(event.target.value)}
            >
              <option value="">사용자 전체</option>
              <option>박지훈</option>
              <option>이서연</option>
              <option>관리자</option>
            </select>
            <select
              aria-label="역할 필터"
              className="min-h-10 pl-gutter-md pr-gutter-xl py-gutter-xs rounded-md border border-outline-variant/50 bg-surface-container-lowest font-label text-label-lg text-on-surface focus:outline-hidden focus:ring-2 focus:ring-primary/40"
              value={role}
              onChange={(event) => setRole(event.target.value)}
            >
              <option value="">역할 전체</option>
              <option>관리자</option>
              <option>교사</option>
            </select>
          </div>
          <div className="bg-surface-container-lowest rounded-lg overflow-hidden">
            <table className="w-full border-collapse text-left">
              <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                <tr>
                  {columns.map((item) => (
                    <th
                      key={item.caption}
                      scope="col"
                      className="px-gutter-xs xl:px-gutter-sm py-gutter-sm font-label text-label-md text-on-surface-variant whitespace-nowrap"
                    >
                      {item.caption}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30">
                {visibleRows.map((item) => (
                  <tr
                    key={item.time}
                    className="hover:bg-surface-container-low/40 transition-colors duration-state-change"
                  >
                    <td className="px-gutter-xs xl:px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                        {item.time}
                      </span>
                    </td>
                    <td className="px-gutter-xs xl:px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <code
                        className={cn(
                          "inline-flex items-center px-1.5 py-0.5 rounded-sm font-mono text-label-md",
                          item.kindClass,
                        )}
                      >
                        {item.kind}
                      </code>
                    </td>
                    <td className="px-gutter-xs xl:px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <span className="font-title text-title-md text-on-surface">{item.user}</span>
                    </td>
                    <td className="px-gutter-xs xl:px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <span
                        className={cn("font-body text-body-md text-on-surface", item.actionClass)}
                      >
                        {item.action}
                      </span>
                    </td>
                    <td className="px-gutter-xs xl:px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <span
                        className={cn(
                          "font-body text-body-md text-on-surface-variant",
                          item.targetClass,
                        )}
                      >
                        {item.target}
                      </span>
                    </td>
                    <td className="px-gutter-xs xl:px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <code className="font-mono text-label-md text-on-surface-variant tabular-nums">
                        {item.ip}
                      </code>
                    </td>
                  </tr>
                ))}
                {visibleRows.length === 0 ? (
                  <EmptyRow colSpan={6}>조건에 맞는 로그가 없습니다.</EmptyRow>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
        {aside}
      </div>
    </>
  );
}

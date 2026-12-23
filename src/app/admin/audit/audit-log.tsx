"use client";

import { useState } from "react";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageTitle } from "@/components/shell/page-layout";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { EmptyCard, ListCard } from "@/components/ui/list-card";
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

const columns = ["시각", "종류", "사용자", "동작", "대상", "IP"];

type AuditEntry = {
  time: string;
  kind: "SYSTEM" | "SUBMISSIONS" | "MERITS" | "봉사시간" | "진급";
  user: string;
  action: string;
  target: string;
  /** 모바일 카드에서 줄여 쓰는 대상 */
  shortTarget?: string;
  ip: string;
};

const kindTone: Record<AuditEntry["kind"], BadgeTone> = {
  SYSTEM: "serenity",
  SUBMISSIONS: "primary",
  MERITS: "error",
  봉사시간: "success",
  진급: "info",
};

const entries: AuditEntry[] = [
  {
    time: "2026.11.25 08:40:02",
    kind: "MERITS",
    user: "박지훈",
    action: "벌점 부여 −3",
    target: "김민준",
    ip: "10.24.12.41",
  },
  {
    time: "2026.11.23 19:44:07",
    kind: "MERITS",
    user: "이서연",
    action: "상점 부여 +3",
    target: "한소희",
    ip: "10.24.12.18",
  },
  {
    time: "2026.11.23 09:05:16",
    kind: "SUBMISSIONS",
    user: "이서연",
    action: "이의신청 인용 · 15점",
    target: "김서연",
    ip: "10.24.12.18",
  },
  {
    time: "2026.11.22 16:30:11",
    kind: "SYSTEM",
    user: "관리자",
    action: "전교생 점수 재계산",
    target: "2026 학년도 (284명)",
    shortTarget: "284명",
    ip: "10.24.10.2",
  },
  {
    time: "2026.11.21 14:18:45",
    kind: "봉사시간",
    user: "이서연",
    action: "봉사활동 승인 4h",
    target: "김민준",
    ip: "10.24.12.18",
  },
  {
    time: "2026.11.20 11:02:39",
    kind: "진급",
    user: "관리자",
    action: "변동자 검수 저장",
    target: "2027 학적 매칭",
    ip: "10.24.10.2",
  },
];

const cellClass = "px-gutter-xs xl:px-gutter-sm py-gutter-sm whitespace-nowrap";
const filterClass =
  "min-h-9 lg:min-h-10 shrink-0 pl-gutter-sm lg:pl-gutter-md pr-5 lg:pr-gutter-xl max-lg:bg-position-[right_2px_center] py-gutter-xs rounded-sm lg:rounded-md border border-outline-variant lg:border-outline-variant/50 bg-surface-container-lowest font-label text-label-md lg:text-label-lg text-on-surface tabular-nums focus:outline-hidden focus:ring-2 focus:ring-inset focus:ring-primary/40";

function roleOf(user: string) {
  return user === "관리자" ? "관리자" : "교사";
}

export function AuditLog({ aside }: { aside: React.ReactNode }) {
  const [tab, setTab] = useState(0);
  const [user, setUser] = useState("");
  const [role, setRole] = useState("");
  const visible = entries.filter(
    (entry) =>
      (tab === 0 || entry.kind === kindTabs[tab].label) &&
      (!user || entry.user === user) &&
      (!role || roleOf(entry.user) === role),
  );

  return (
    <>
      <div className="flex flex-col gap-gutter-sm">
        <Breadcrumb items={["관리자", "감사 로그"]} />
        <div className="flex flex-wrap items-center gap-gutter-sm lg:gap-gutter-md">
          <PageTitle>감사 로그</PageTitle>
          <SegmentedTabs
            label="감사 로그 종류"
            size="sm"
            mobile="chips-primary"
            items={kindTabs}
            onChange={setTab}
          />
        </div>
      </div>
      <div className="flex max-lg:flex-col items-stretch lg:items-start gap-gutter-md">
        <div className="flex-1 min-w-0 flex flex-col gap-gutter-md lg:gap-gutter-sm">
          <div className="flex lg:flex-wrap items-center gap-gutter-xs lg:gap-gutter-sm max-lg:overflow-x-auto">
            <select
              aria-label="기간 필터"
              className={filterClass}
              defaultValue="2026.11.01 – 11.25"
            >
              <option>2026.11.01 – 11.25</option>
              <option>최근 7일</option>
              <option>2026학년도 전체</option>
            </select>
            <select
              aria-label="사용자 필터"
              className={filterClass}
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
              className={filterClass}
              value={role}
              onChange={(event) => setRole(event.target.value)}
            >
              <option value="">역할 전체</option>
              <option>관리자</option>
              <option>교사</option>
            </select>
          </div>
          <div className="flex flex-col gap-gutter-sm lg:hidden">
            {visible.map((entry) => (
              <ListCard
                key={entry.time}
                dense
                title={`${entry.user} · ${entry.action} (${entry.shortTarget ?? entry.target})`}
                caption={
                  <span className="tabular-nums whitespace-normal">
                    {entry.time} · {entry.ip}
                  </span>
                }
                trailing={
                  <Badge tone={kindTone[entry.kind]} size="sm">
                    {entry.kind}
                  </Badge>
                }
              />
            ))}
            {visible.length === 0 ? <EmptyCard>조건에 맞는 로그가 없습니다.</EmptyCard> : null}
          </div>
          <div className="max-lg:hidden bg-surface-container-lowest rounded-lg overflow-hidden">
            <table className="w-full border-collapse text-left">
              <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                <tr>
                  {columns.map((column) => (
                    <th
                      key={column}
                      scope="col"
                      className={cn(cellClass, "font-label text-label-md text-on-surface-variant")}
                    >
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30 font-body text-body-md text-on-surface-variant tabular-nums">
                {visible.map((entry) => (
                  <tr
                    key={entry.time}
                    className="hover:bg-surface-container-low/40 transition-colors duration-state-change"
                  >
                    <td className={cn(cellClass, "text-body-sm")}>{entry.time}</td>
                    <td className={cellClass}>
                      <Badge tone={kindTone[entry.kind]} className="px-1.5! py-0.5! font-mono!">
                        {entry.kind}
                      </Badge>
                    </td>
                    <td className={cn(cellClass, "font-title text-title-md text-on-surface")}>
                      {entry.user}
                    </td>
                    <td className={cn(cellClass, "text-on-surface")}>{entry.action}</td>
                    <td className={cellClass}>{entry.target}</td>
                    <td className={cn(cellClass, "font-mono text-label-md")}>{entry.ip}</td>
                  </tr>
                ))}
                {visible.length === 0 ? (
                  <EmptyRow colSpan={columns.length}>조건에 맞는 로그가 없습니다.</EmptyRow>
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

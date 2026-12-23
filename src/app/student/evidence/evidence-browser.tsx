"use client";

import { useState } from "react";
import { DialogButton } from "@/components/dialogs/dialog-button";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { SelectableRow, EmptyRow } from "@/components/ui/table-rows";
import { cn } from "@/lib/cn";

const statusTabs: Array<{ label: string; statuses?: string[] }> = [
  { label: "전체" },
  { label: "제출완료·검토중", statuses: ["제출완료", "검토중"] },
  { label: "인정완료", statuses: ["인정완료"] },
  { label: "반려·재제출요청", statuses: ["반려", "재제출요청"] },
  { label: "이의신청", statuses: ["이의신청"] },
];

const columns: Array<{ caption: string; className?: string }> = [
  { caption: "제출일", className: "whitespace-nowrap" },
  { caption: "영역 / 항목", className: "whitespace-nowrap" },
  { caption: "제목" },
  { caption: "점수", className: "text-right whitespace-nowrap" },
  { caption: "상태", className: "whitespace-nowrap" },
];

const rows: Array<{
  submittedAt: string;
  area: string;
  title: string;
  score: string;
  scoreClass: string;
  status: string;
  statusTone: BadgeTone;
  actions: React.ReactNode;
}> = [
  {
    submittedAt: "11.20",
    area: "외국어 능력 / 공인 어학",
    title: "TOEIC 성적표 (2회차)",
    score: "—",
    scoreClass: "text-on-surface-variant",
    status: "제출완료",
    statusTone: "pending",
    actions: (
      <DialogButton
        dialog="delete-confirm"
        className="font-label text-label-md text-error hover:underline"
      >
        삭제
      </DialogButton>
    ),
  },
  {
    submittedAt: "11.18",
    area: "전문기술역량 / 대회",
    title: "교내 해커톤 장려상",
    score: "—",
    scoreClass: "text-on-surface-variant",
    status: "검토중",
    statusTone: "info",
    actions: null,
  },
  {
    submittedAt: "11.02",
    area: "전문기술역량 / 자격증",
    title: "정보처리기능사 최종 합격",
    score: "40",
    scoreClass: "text-on-surface",
    status: "인정완료",
    statusTone: "success",
    actions: (
      <DialogButton
        dialog="appeal-create"
        className="font-label text-label-md text-primary hover:underline"
      >
        이의신청
      </DialogButton>
    ),
  },
  {
    submittedAt: "10.27",
    area: "인문학적 소양 / 독서",
    title: "3분기 독서 기록",
    score: "—",
    scoreClass: "text-on-surface-variant",
    status: "재제출요청",
    statusTone: "warning",
    actions: (
      <DialogButton
        dialog="evidence-resubmit"
        className="font-label text-label-md text-primary hover:underline"
      >
        보완 재제출
      </DialogButton>
    ),
  },
  {
    submittedAt: "10.15",
    area: "인성/직업의식 / 교내 활동",
    title: "학생회 기획부 활동 보고",
    score: "0",
    scoreClass: "text-on-surface",
    status: "반려",
    statusTone: "error",
    actions: (
      <DialogButton
        dialog="evidence-resubmit"
        className="font-label text-label-md text-primary hover:underline"
      >
        보완 재제출
      </DialogButton>
    ),
  },
  {
    submittedAt: "09.30",
    area: "전문기술역량 / 프로젝트",
    title: "졸업 작품 중간 산출물",
    score: "30",
    scoreClass: "text-on-surface",
    status: "이의신청",
    statusTone: "appeal",
    actions: null,
  },
];

export function EvidenceBrowser() {
  const [tab, setTab] = useState(0);
  const [area, setArea] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("11.02");

  const { statuses } = statusTabs[tab];
  const visibleRows = rows.filter(
    (row) =>
      (!statuses || statuses.includes(row.status)) &&
      row.area.startsWith(area) &&
      row.title.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <main className="flex-1 min-w-0 p-gutter-lg flex flex-col gap-gutter-lg">
      <div className="flex flex-col gap-gutter-sm">
        <nav
          aria-label="경로"
          className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant"
        >
          <span>학생</span>
          <span aria-hidden="true">›</span>
          <span className="text-on-surface">증빙 내역</span>
        </nav>
        <div className="flex items-center justify-between gap-gutter-md">
          <h1 className="font-headline text-headline-lg text-on-surface">증빙 제출</h1>
          <Button
            variant="neutral"
            size="md"
            dialog="evidence-submit"
            className="gap-gutter-xs shrink-0"
          >
            <Icon name="add" className="text-[18px]" />
            신규 증빙 제출
          </Button>
        </div>
        <SegmentedTabs
          label="증빙 상태 필터"
          className="self-start"
          items={statusTabs}
          onChange={setTab}
        />
      </div>
      <section aria-label="증빙 목록 필터" className="flex flex-wrap items-center gap-gutter-sm">
        <select
          aria-label="학년도 필터"
          className="px-gutter-md py-gutter-sm rounded-md border-0 bg-surface-container-lowest font-body text-body-sm text-on-surface focus:ring-2 focus:ring-primary/40"
          defaultValue="학년도 2026"
        >
          <option>학년도 2026</option>
          <option>학년도 2025</option>
        </select>
        <select
          aria-label="인증 영역 필터"
          className="px-gutter-md py-gutter-sm rounded-md border-0 bg-surface-container-lowest font-body text-body-sm text-on-surface focus:ring-2 focus:ring-primary/40"
          value={area}
          onChange={(event) => setArea(event.target.value)}
        >
          <option value="">인증 영역 전체 영역</option>
          <option>전문기술역량</option>
          <option>외국어 능력</option>
          <option>인문학적 소양</option>
          <option>인성/직업의식</option>
        </select>
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Icon
            name="search"
            className="text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
          />
          <input
            type="search"
            placeholder="제목 검색"
            aria-label="제목 검색"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="w-full pl-9 pr-gutter-md py-gutter-sm rounded-md border-0 bg-surface-container-lowest font-body text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:ring-2 focus:ring-primary/40"
          />
        </div>
      </section>
      <section aria-label="증빙 제출 목록" className="flex flex-col gap-gutter-sm">
        <div className="bg-surface-container-lowest rounded-lg overflow-hidden">
          <table className="w-full border-collapse text-left">
            <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
              <tr>
                {columns.map((item) => (
                  <th
                    key={item.caption}
                    scope="col"
                    className={cn(
                      "px-gutter-sm py-gutter-sm font-label text-label-md text-on-surface-variant",
                      item.className,
                    )}
                  >
                    {item.caption}
                  </th>
                ))}
                <th
                  scope="col"
                  className="px-gutter-sm py-gutter-sm font-label text-label-md text-on-surface-variant text-right whitespace-nowrap"
                >
                  <span className="sr-only">작업</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {visibleRows.map((item) => (
                <SelectableRow
                  key={item.submittedAt}
                  selected={item.submittedAt === selected}
                  onSelect={() => setSelected(item.submittedAt)}
                >
                  <td className="px-gutter-sm py-gutter-md font-body text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap">
                    {item.submittedAt}
                  </td>
                  <td className="px-gutter-sm py-gutter-md font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                    {item.area}
                  </td>
                  <td className="px-gutter-sm py-gutter-md font-title text-title-md text-on-surface">
                    {item.title}
                  </td>
                  <td
                    className={cn(
                      "px-gutter-sm py-gutter-md font-title text-title-md text-right tabular-nums whitespace-nowrap",
                      item.scoreClass,
                    )}
                  >
                    {item.score}
                  </td>
                  <td className="px-gutter-sm py-gutter-md whitespace-nowrap">
                    <Badge tone={item.statusTone}>{item.status}</Badge>
                  </td>
                  <td className="px-gutter-sm py-gutter-md text-right whitespace-nowrap">
                    {item.actions}
                  </td>
                </SelectableRow>
              ))}
              {visibleRows.length === 0 ? (
                <EmptyRow colSpan={6}>조건에 맞는 증빙이 없습니다.</EmptyRow>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

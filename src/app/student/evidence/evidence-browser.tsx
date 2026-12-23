"use client";

import { useRef, useState } from "react";
import { DialogButton } from "@/components/dialogs/dialog-button";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageMain, PageTitle } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Fab } from "@/components/ui/fab";
import { Icon } from "@/components/ui/icon";
import { EmptyCard, ListCard } from "@/components/ui/list-card";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { SelectableRow, EmptyRow } from "@/components/ui/table-rows";
import { cn } from "@/lib/cn";
import { EvidenceDetail } from "./evidence-detail";
import { evidences, statusConfig, type Evidence, type EvidenceStatus } from "./evidences";

const statusTabs: Array<{ label: string; statuses?: EvidenceStatus[] }> = [
  { label: "전체" },
  { label: "제출완료·검토중", statuses: ["제출완료", "검토중"] },
  { label: "인정완료", statuses: ["인정완료"] },
  { label: "반려·재제출요청", statuses: ["반려", "재제출요청"] },
  { label: "이의신청", statuses: ["이의신청"] },
];

const filterClass =
  "min-w-0 px-gutter-sm lg:px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 lg:border-0 bg-surface-container-lowest font-body text-body-sm text-on-surface focus:ring-2 focus:ring-primary/40";

const columns: Array<{ caption: string; className?: string }> = [
  { caption: "제출일", className: "whitespace-nowrap" },
  { caption: "영역 / 항목", className: "whitespace-nowrap" },
  { caption: "제목" },
  { caption: "점수", className: "text-right whitespace-nowrap" },
  { caption: "상태", className: "whitespace-nowrap" },
];

export function EvidenceBrowser() {
  const [tab, setTab] = useState(0);
  const [area, setArea] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(evidences[2]);
  const detailRef = useRef<HTMLElement>(null);

  const { statuses } = statusTabs[tab];
  const visibleEvidences = evidences.filter(
    (row) =>
      (!statuses || statuses.includes(row.status)) &&
      row.area.startsWith(area) &&
      row.title.toLowerCase().includes(query.trim().toLowerCase()),
  );

  /** 모바일에서는 상세가 목록 아래에 있어 그 자리로 옮겨 준다. */
  function selectFromCard(evidence: Evidence) {
    setSelected(evidence);
    detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <>
      <PageMain>
        <div className="flex flex-col gap-gutter-md lg:gap-gutter-sm">
          <Breadcrumb items={["학생", "증빙 내역"]} />
          <div className="flex items-center justify-between gap-gutter-md">
            <PageTitle>증빙 제출</PageTitle>
            <Button
              variant="neutral"
              size="md"
              dialog="evidence-submit"
              className="gap-gutter-xs shrink-0 max-lg:hidden"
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
        <section
          aria-label="증빙 목록 필터"
          className="max-lg:grid max-lg:grid-cols-2 lg:flex lg:flex-wrap lg:items-center gap-gutter-sm"
        >
          <select aria-label="학년도 필터" className={filterClass} defaultValue="학년도 2026">
            <option>학년도 2026</option>
            <option>학년도 2025</option>
          </select>
          <select
            aria-label="인증 영역 필터"
            className={filterClass}
            value={area}
            onChange={(event) => setArea(event.target.value)}
          >
            <option value="">전체 영역</option>
            <option>전문기술역량</option>
            <option>외국어 능력</option>
            <option>인문학적 소양</option>
            <option>인성/직업의식</option>
          </select>
          <div className="relative flex-1 min-w-[220px] max-w-sm max-lg:hidden">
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
          <div className="bg-surface-container-lowest rounded-lg overflow-hidden max-lg:hidden">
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
                {visibleEvidences.map((evidence) => {
                  const { tone, action } = statusConfig[evidence.status];
                  return (
                    <SelectableRow
                      key={evidence.id}
                      selected={evidence === selected}
                      onSelect={() => setSelected(evidence)}
                    >
                      <td className="px-gutter-sm py-gutter-md font-body text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap">
                        {evidence.submittedAt.slice(5)}
                      </td>
                      <td className="px-gutter-sm py-gutter-md font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                        {evidence.area} / {evidence.item}
                      </td>
                      <td className="px-gutter-sm py-gutter-md font-title text-title-md text-on-surface">
                        {evidence.title}
                      </td>
                      <td
                        className={cn(
                          "px-gutter-sm py-gutter-md font-title text-title-md text-right tabular-nums whitespace-nowrap",
                          evidence.score === undefined
                            ? "text-on-surface-variant"
                            : "text-on-surface",
                        )}
                      >
                        {evidence.score ?? "—"}
                      </td>
                      <td className="px-gutter-sm py-gutter-md whitespace-nowrap">
                        <Badge tone={tone}>{evidence.status}</Badge>
                      </td>
                      <td className="px-gutter-sm py-gutter-md text-right whitespace-nowrap">
                        {action ? (
                          <DialogButton
                            dialog={action.dialog}
                            className={cn(
                              "font-label text-label-md hover:underline",
                              action.destructive ? "text-error" : "text-primary",
                            )}
                          >
                            {action.label}
                          </DialogButton>
                        ) : null}
                      </td>
                    </SelectableRow>
                  );
                })}
                {visibleEvidences.length === 0 ? (
                  <EmptyRow colSpan={6}>조건에 맞는 증빙이 없습니다.</EmptyRow>
                ) : null}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col gap-gutter-sm lg:hidden">
            {visibleEvidences.map((evidence) => (
              <ListCard
                key={evidence.id}
                title={evidence.title}
                caption={[
                  evidence.submittedAt.slice(5),
                  `${evidence.area} / ${evidence.item}`,
                  evidence.score === undefined ? null : `${evidence.score}점`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
                trailing={
                  <Badge tone={statusConfig[evidence.status].tone} size="sm">
                    {evidence.status}
                  </Badge>
                }
                selected={evidence === selected}
                onSelect={() => selectFromCard(evidence)}
              />
            ))}
            {visibleEvidences.length === 0 ? (
              <EmptyCard>조건에 맞는 증빙이 없습니다.</EmptyCard>
            ) : null}
          </div>
        </section>
        <Fab icon="add" label="증빙 제출" dialog="evidence-submit" />
      </PageMain>
      <EvidenceDetail ref={detailRef} evidence={selected} />
    </>
  );
}

"use client";

import { useState } from "react";
import { PageMain, PageTitle } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Fab } from "@/components/ui/fab";
import { Icon } from "@/components/ui/icon";
import { EmptyCard, ListCard } from "@/components/ui/list-card";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { EmptyRow, SelectableRow } from "@/components/ui/table-rows";
import { useAcademicYear, useAuth } from "@/lib/api";
import type { StudentSubmissionRow } from "@/lib/api/endpoints/student";
import { cn } from "@/lib/cn";
import { useUrlTab } from "@/lib/hooks/use-url-tab";
import { formatKstDate, formatScore, submissionStatusText, submissionStatusTone } from "@/lib/certification";
import { ErrorNotice } from "@/components/ui/error-notice";
import { EvidenceDetailPanel } from "./evidence-detail";
import {
  canAppealEvidence,
  canDeleteEvidence,
  canResubmitEvidence,
  evidenceCategory,
  evidenceTitle,
} from "./evidences";
import { useEvidenceActions } from "./use-evidence-actions";
import { useSubmissions } from "./use-submissions";

const statusTabs: Array<{ label: string; codes?: number[] }> = [
  { label: "전체" },
  { label: "심사 대기·심사 중", codes: [1, 2] },
  { label: "인정완료", codes: [3, 7, 8] },
  { label: "반려·보완요청", codes: [4, 5] },
  { label: "이의신청", codes: [6] },
];

/** 다른 화면에서 이 탭으로 바로 연결할 때 주소에 쓰는 이름. statusTabs와 순서가 같다. */
const tabParams = ["all", "waiting", "approved", "revision", "appeal"];

const columns: Array<{ caption: string; className?: string }> = [
  { caption: "제출일" },
  { caption: "제출 내용", className: "w-full" },
  { caption: "인정 점수", className: "text-right" },
  { caption: "상태" },
];

export function EvidenceBrowser() {
  const { user } = useAuth();
  const { year } = useAcademicYear();
  const { showDetail } = useEvidenceActions();
  const list = useSubmissions(user?.student_id ?? null, year);

  const [tab, setTab] = useUrlTab(tabParams);
  const [area, setArea] = useState("");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const rows = list.data?.items ?? [];
  const areaOptions = Array.from(new Set(rows.map((row) => row.area_name)));
  // 학년도를 바꾸면 고른 영역이 목록에 없을 수 있다.
  const activeArea = areaOptions.includes(area) ? area : "";
  const { codes } = statusTabs[tab];
  const keyword = query.trim().toLowerCase();
  const visible = rows.filter(
    (row) =>
      (!codes || codes.includes(row.status_code)) &&
      (!activeArea || row.area_name === activeArea) &&
      (!keyword ||
        `${row.area_name} ${row.item_name ?? ""} ${row.detail ?? ""}`
          .toLowerCase()
          .includes(keyword)),
  );
  const selected = visible.find((row) => row.submission_id === selectedId) ?? visible[0] ?? null;

  const emptyMessage =
    rows.length === 0
      ? `${year}학년도에 제출한 증빙이 없습니다. ‘증빙 제출’에서 첫 증빙을 올려 보세요.`
      : "조건에 맞는 증빙이 없습니다. 상태나 영역을 바꿔 보세요.";

  return (
    <>
      <PageMain>
        <div className="flex flex-col gap-gutter-md">
          <PageTitle>증빙 내역</PageTitle>
          <SegmentedTabs
            label="증빙 상태"
            className="self-start"
            items={statusTabs}
            selectedIndex={tab}
            onChange={setTab}
          />
        </div>
        <section aria-label="증빙 찾기" className="flex items-center gap-gutter-sm">
          <select
            aria-label="인증 영역"
            className="min-w-0 max-lg:flex-1 min-h-10 px-gutter-sm lg:px-gutter-md rounded-md border border-outline-variant/60 lg:border-0 bg-surface-container-lowest font-body text-body-sm text-on-surface focus:ring-2 focus:ring-primary/40"
            value={activeArea}
            onChange={(event) => setArea(event.target.value)}
          >
            <option value="">전체 영역</option>
            {areaOptions.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <div className="relative flex-1 min-w-0 lg:max-w-sm">
            <Icon
              name="search"
              className="text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
            />
            <input
              type="search"
              placeholder="증빙 검색"
              aria-label="제목·항목 검색"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="w-full min-h-10 pl-9 pr-gutter-md rounded-md border border-outline-variant/60 lg:border-0 bg-surface-container-lowest font-body text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:ring-2 focus:ring-primary/40"
            />
          </div>
        </section>
        {list.error ? <ErrorNotice onRetry={list.reload}>{list.error}</ErrorNotice> : null}
        {list.data?.truncated ? (
          <p className="font-body text-body-sm text-on-surface-variant">
            증빙이 많아 {rows.length}건만 보입니다.
          </p>
        ) : null}
        {list.data || list.isLoading ? (
          <section aria-label="증빙 목록">
            <div className="bg-surface-container-lowest rounded-lg overflow-hidden max-lg:hidden">
              <table className="w-full border-collapse text-left">
                <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                  <tr>
                    {columns.map((item) => (
                      <th
                        key={item.caption}
                        scope="col"
                        className={cn(
                          "px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant whitespace-nowrap",
                          item.className,
                        )}
                      >
                        {item.caption}
                      </th>
                    ))}
                    <th scope="col">
                      <span className="sr-only">할 일</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/30">
                  {list.isLoading ? (
                    <EmptyRow colSpan={5}>증빙을 불러오는 중입니다...</EmptyRow>
                  ) : visible.length === 0 ? (
                    <EmptyRow colSpan={5}>{emptyMessage}</EmptyRow>
                  ) : (
                    visible.map((evidence) => (
                      <SelectableRow
                        key={evidence.submission_id}
                        selected={evidence === selected}
                        onSelect={() => setSelectedId(evidence.submission_id)}
                      >
                        <td className="px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap">
                          {formatKstDate(evidence.created_at).slice(5)}
                        </td>
                        <td className="px-gutter-md py-gutter-sm">
                          <div className="font-title text-title-md text-on-surface">
                            {evidenceTitle(evidence)}
                          </div>
                          <div className="font-body text-body-sm text-on-surface-variant">
                            {evidenceCategory(evidence)}
                          </div>
                        </td>
                        <td className="px-gutter-md py-gutter-sm font-title text-title-md text-right tabular-nums whitespace-nowrap">
                          {formatScore(evidence.score)}
                        </td>
                        <td className="px-gutter-md py-gutter-sm whitespace-nowrap">
                          <Badge tone={submissionStatusTone(evidence.status_code, evidence.status)}>
                            {submissionStatusText(evidence.status_code, evidence.status)}
                          </Badge>
                        </td>
                        <td className="pr-gutter-sm py-gutter-sm text-right whitespace-nowrap">
                          <RowAction evidence={evidence} />
                        </td>
                      </SelectableRow>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex flex-col gap-gutter-sm lg:hidden">
              {list.isLoading ? (
                <EmptyCard>증빙을 불러오는 중입니다...</EmptyCard>
              ) : visible.length === 0 ? (
                <EmptyCard>{emptyMessage}</EmptyCard>
              ) : (
                visible.map((evidence) => (
                  <ListCard
                    key={evidence.submission_id}
                    title={evidenceTitle(evidence)}
                    caption={[
                      formatKstDate(evidence.created_at).slice(5),
                      evidenceCategory(evidence),
                      evidence.score === null ? null : formatScore(evidence.score),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                    trailing={
                      <Badge
                        tone={submissionStatusTone(evidence.status_code, evidence.status)}
                        size="sm"
                      >
                        {submissionStatusText(evidence.status_code, evidence.status)}
                      </Badge>
                    }
                    onSelect={() => showDetail(evidence)}
                  />
                ))
              )}
            </div>
          </section>
        ) : null}
        <Fab icon="add" label="증빙 제출" dialog="evidence-submit" />
      </PageMain>
      {selected ? <EvidenceDetailPanel evidence={selected} /> : null}
    </>
  );
}

/** 상태에 따라 가장 먼저 필요한 일 하나. 나머지는 상세에서 할 수 있다. */
function RowAction({ evidence }: { evidence: StudentSubmissionRow }) {
  const { resubmit, appeal, remove } = useEvidenceActions();
  const code = evidence.status_code;
  const action = canDeleteEvidence(code)
    ? { label: "삭제", run: remove }
    : canResubmitEvidence(code)
      ? { label: "다시 제출", run: resubmit }
      : canAppealEvidence(code)
        ? { label: "이의신청", run: appeal }
        : null;
  if (!action) return null;

  return (
    <Button
      variant={action.run === remove ? "dangerText" : "text"}
      label="md"
      size="sm"
      aria-label={`${action.label}, ${evidenceTitle(evidence)}`}
      onClick={(event) => {
        event.stopPropagation();
        action.run(evidence);
      }}
    >
      {action.label}
    </Button>
  );
}

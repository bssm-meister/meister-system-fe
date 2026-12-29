"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageMain, PageTitle } from "@/components/shell/page-layout";
import { usePanelScroll } from "@/components/shell/use-panel-scroll";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Fab } from "@/components/ui/fab";
import { Icon } from "@/components/ui/icon";
import { EmptyCard, ListCard } from "@/components/ui/list-card";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { EmptyRow, SelectableRow } from "@/components/ui/table-rows";
import {
  studentApi,
  submissionsApi,
  useAcademicYear,
  useAuth,
} from "@/lib/api";
import type { SubmissionDetailView } from "@/lib/api/endpoints/submissions";
import { cn } from "@/lib/cn";
import { formatKstDate, formatScore } from "../certification";
import { EvidenceDetail } from "./evidence-detail";
import {
  canAppealEvidence,
  canDeleteEvidence,
  canResubmitEvidence,
  getEvidenceTone,
  type EvidenceListItem,
} from "./evidences";

const statusTabs: Array<{ label: string; codes?: number[] }> = [
  { label: "전체" },
  { label: "제출완료·검토중", codes: [1, 2] },
  { label: "인정완료", codes: [3, 7, 8] },
  { label: "반려·보완요청", codes: [4, 5] },
  { label: "이의신청", codes: [6] },
];

const filterClass =
  "min-w-0 px-gutter-sm lg:px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 lg:border-0 bg-surface-container-lowest font-body text-body-sm text-on-surface focus:ring-2 focus:ring-primary/40";

const columns: Array<{ caption: string; className?: string }> = [
  { caption: "제출일", className: "whitespace-nowrap" },
  { caption: "영역 / 항목", className: "whitespace-nowrap" },
  { caption: "점수", className: "text-right whitespace-nowrap" },
  { caption: "상태", className: "whitespace-nowrap" },
];

export function EvidenceBrowser() {
  const { user } = useAuth();
  const { year, setYear, years } = useAcademicYear();
  const { open } = useDialog();
  const studentId = user?.student_id ?? null;

  const [tab, setTab] = useState(0);
  const [area, setArea] = useState("");
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<EvidenceListItem[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<SubmissionDetailView | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { panelRef, scrollToPanel } = usePanelScroll();

  const loadList = useCallback(async () => {
    if (!studentId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await studentApi.submissions(studentId, { year, page: 1, size: 100 });
      const items = res.data?.items ?? [];
      setRows(items);
      setSelectedId((prev) =>
        prev && items.some((item) => item.submission_id === prev)
          ? prev
          : items[0]?.submission_id ?? null,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "증빙 목록을 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }, [studentId, year]);

  useEffect(() => {
    queueMicrotask(() => {
      void loadList();
    });
  }, [loadList]);

  const loadDetail = useCallback(async (id: number | null) => {
    if (!id) {
      setDetail(null);
      return;
    }
    try {
      const res = await submissionsApi.detail(id);
      setDetail(res);
    } catch {
      setDetail(null);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void loadDetail(selectedId);
    });
  }, [selectedId, loadDetail]);

  const areaOptions = useMemo(
    () => Array.from(new Set(rows.map((row) => row.area_name))),
    [rows],
  );

  const { codes } = statusTabs[tab];
  const visibleEvidences = rows.filter((row) => {
    const keyword = query.trim().toLowerCase();
    return (
      (!codes || codes.includes(row.status_code)) &&
      (!area || row.area_name === area) &&
      (!keyword ||
        `${row.area_name} ${row.item_name ?? ""}`.toLowerCase().includes(keyword))
    );
  });

  const selected =
    visibleEvidences.find((row) => row.submission_id === selectedId) ?? visibleEvidences[0] ?? null;

  const refreshAll = useCallback(async () => {
    await loadList();
    if (selectedId) await loadDetail(selectedId);
  }, [loadList, loadDetail, selectedId]);

  async function handleDelete(item: EvidenceListItem) {
    try {
      let version =
        detail && detail.submission_id === item.submission_id ? detail.version : undefined;
      if (version === undefined) {
        const fetched = await submissionsApi.detail(item.submission_id);
        version = fetched.version;
      }
      await submissionsApi.remove(item.submission_id, version);
      await loadList();
    } catch (err) {
      setError(err instanceof Error ? err.message : "증빙 삭제에 실패했습니다.");
    }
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
              onClick={() => open("evidence-submit", { data: { onSaved: refreshAll } })}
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
        {error ? (
          <div
            role="alert"
            className="rounded-md bg-error-container text-error p-gutter-md font-body text-body-sm"
          >
            {error}
          </div>
        ) : null}
        <section
          aria-label="증빙 목록 필터"
          className="max-lg:grid max-lg:grid-cols-2 lg:flex lg:flex-wrap lg:items-center gap-gutter-sm"
        >
          <select
            aria-label="학년도 필터"
            className={filterClass}
            value={year}
            onChange={(event) => setYear(Number(event.target.value))}
          >
            {(years.length > 0 ? years : [year]).map((y) => (
              <option key={y} value={y}>
                학년도 {y}
              </option>
            ))}
          </select>
          <select
            aria-label="인증 영역 필터"
            className={filterClass}
            value={area}
            onChange={(event) => setArea(event.target.value)}
          >
            <option value="">전체 영역</option>
            {areaOptions.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <div className="relative flex-1 min-w-[220px] max-w-sm max-lg:hidden">
            <Icon
              name="search"
              className="text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
            />
            <input
              type="search"
              placeholder="영역·항목 검색"
              aria-label="영역·항목 검색"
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
                {loading ? (
                  <EmptyRow colSpan={5}>목록을 불러오는 중...</EmptyRow>
                ) : visibleEvidences.length === 0 ? (
                  <EmptyRow colSpan={5}>조건에 맞는 증빙이 없습니다.</EmptyRow>
                ) : (
                  visibleEvidences.map((evidence) => (
                    <SelectableRow
                      key={evidence.submission_id}
                      selected={evidence.submission_id === selected?.submission_id}
                      onSelect={() => setSelectedId(evidence.submission_id)}
                    >
                      <td className="px-gutter-sm py-gutter-md font-body text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap">
                        {formatKstDate(evidence.created_at).slice(5)}
                      </td>
                      <td className="px-gutter-sm py-gutter-md font-body text-body-sm text-on-surface">
                        <span className="text-on-surface-variant">{evidence.area_name} / </span>
                        <span className="font-title text-title-sm">
                          {evidence.item_name ?? `#${evidence.submission_id}`}
                        </span>
                      </td>
                      <td className="px-gutter-sm py-gutter-md font-title text-title-md text-right tabular-nums whitespace-nowrap">
                        {formatScore(evidence.score, "")}
                      </td>
                      <td className="px-gutter-sm py-gutter-md whitespace-nowrap">
                        <Badge tone={getEvidenceTone(evidence)}>{evidence.status}</Badge>
                      </td>
                      <td className="px-gutter-sm py-gutter-md text-right whitespace-nowrap">
                        {canDeleteEvidence(evidence.status_code) ? (
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              void handleDelete(evidence);
                            }}
                            className="font-label text-label-md text-error hover:underline"
                          >
                            삭제
                          </button>
                        ) : canResubmitEvidence(evidence.status_code) ? (
                          <Button
                            variant="text"
                            size="sm"
                            onClick={(event) => {
                              event.stopPropagation();
                              open("evidence-resubmit", {
                                data: {
                                  submissionId: evidence.submission_id,
                                  version: evidence.version,
                                  title: evidence.item_name ?? undefined,
                                  area: evidence.area_name,
                                  onSaved: refreshAll,
                                  onConflict: refreshAll,
                                },
                              });
                            }}
                          >
                            보완 재제출
                          </Button>
                        ) : canAppealEvidence(evidence.status_code) ? (
                          <Button
                            variant="text"
                            size="sm"
                            onClick={(event) => {
                              event.stopPropagation();
                              open("appeal-create", {
                                data: {
                                  submissionId: evidence.submission_id,
                                  version: evidence.version,
                                  title: evidence.item_name ?? undefined,
                                  currentScore: evidence.score,
                                  onSaved: refreshAll,
                                  onConflict: refreshAll,
                                },
                              });
                            }}
                          >
                            이의신청
                          </Button>
                        ) : null}
                      </td>
                    </SelectableRow>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col gap-gutter-sm lg:hidden">
            {visibleEvidences.map((evidence) => (
              <ListCard
                key={evidence.submission_id}
                title={evidence.item_name ?? `증빙 #${evidence.submission_id}`}
                caption={[
                  formatKstDate(evidence.created_at).slice(5),
                  evidence.area_name,
                  evidence.score == null ? null : `${evidence.score}점`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
                trailing={
                  <Badge tone={getEvidenceTone(evidence)} size="sm">
                    {evidence.status}
                  </Badge>
                }
                selected={evidence.submission_id === selected?.submission_id}
                onSelect={() => {
                  setSelectedId(evidence.submission_id);
                  scrollToPanel();
                }}
              />
            ))}
            {!loading && visibleEvidences.length === 0 ? (
              <EmptyCard>조건에 맞는 증빙이 없습니다.</EmptyCard>
            ) : null}
          </div>
        </section>
        <Fab
          icon="add"
          label="증빙 제출"
          dialog="evidence-submit"
          dialogData={{ onSaved: refreshAll }}
        />
      </PageMain>
      {selected ? (
        <EvidenceDetail
          ref={panelRef}
          evidence={selected}
          detail={detail?.submission_id === selected.submission_id ? detail : null}
          onRefresh={refreshAll}
          onDelete={() => void handleDelete(selected)}
        />
      ) : null}
    </>
  );
}

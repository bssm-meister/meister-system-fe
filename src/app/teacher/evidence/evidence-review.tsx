"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { submissionStatusTone, formatKstDate } from "@/app/student/certification";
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
  submissionsApi,
  useAcademicYear,
  useAuth,
} from "@/lib/api";
import type { SubmissionDetailView } from "@/lib/api/endpoints/submissions";
import { cn } from "@/lib/cn";
import { formatTeacherCaption } from "../class-info";
import { ReviewPanel } from "./review-panel";
import { isAppealSubmission, isPendingSubmission, type SubmissionItem } from "./submissions";

const columns = [
  { caption: "제출일", className: "whitespace-nowrap" },
  { caption: "학생", className: "whitespace-nowrap" },
  { caption: "영역 / 항목", className: "whitespace-nowrap" },
  { caption: "제목" },
  { caption: "점수", className: "text-right whitespace-nowrap" },
  { caption: "상태", className: "pr-gutter-md whitespace-nowrap" },
];

const queues: Array<{ label: string; includes: (code: number) => boolean }> = [
  { label: "심사 대기 목록", includes: isPendingSubmission },
  { label: "이의신청 목록", includes: isAppealSubmission },
  {
    label: "심사 완료 목록",
    includes: (code) => !isPendingSubmission(code) && !isAppealSubmission(code),
  },
];

const filterClass =
  "shrink-0 max-lg:h-9 px-gutter-sm py-gutter-xs rounded-sm lg:rounded-md border border-outline-variant lg:border-0 bg-surface-container-lowest font-label lg:font-body text-label-md lg:text-body-sm text-on-surface";

export function EvidenceReview() {
  const { user } = useAuth();
  const { year } = useAcademicYear();
  const { open } = useDialog();
  const { panelRef, scrollToPanel } = usePanelScroll();

  const [rows, setRows] = useState<SubmissionItem[]>([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [area, setArea] = useState("");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<SubmissionDetailView | null>(null);
  const [checkedIds, setCheckedIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await submissionsApi.list({ year, page: 1, size: 100 });
      const list = Array.isArray(res.data) ? res.data : [];
      setRows(list);
      setSelectedId((prev) =>
        prev && list.some((row) => row.submission_id === prev)
          ? prev
          : list[0]?.submission_id ?? null,
      );
      setCheckedIds((prev) => prev.filter((id) => list.some((row) => row.submission_id === id)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "증빙 심사 목록을 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }, [year]);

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

  const refreshAll = useCallback(async () => {
    await loadList();
    if (selectedId) await loadDetail(selectedId);
  }, [loadList, loadDetail, selectedId]);

  const areaOptions = useMemo(
    () => Array.from(new Set(rows.map((row) => row.area_name))),
    [rows],
  );

  const queue = queues[queueIndex];
  const countIn = (index: number) => rows.filter((row) => queues[index].includes(row.status_code)).length;
  const visible = rows.filter((row) => {
    const keyword = query.trim().toLowerCase();
    return (
      queue.includes(row.status_code) &&
      (!area || row.area_name === area) &&
      (!keyword ||
        `${row.student_name} ${row.detail ?? ""} ${row.item_name ?? ""}`
          .toLowerCase()
          .includes(keyword))
    );
  });

  const selected = visible.find((row) => row.submission_id === selectedId) ?? visible[0] ?? null;
  const checked =
    queueIndex === 0 ? visible.filter((row) => checkedIds.includes(row.submission_id)) : [];
  const allChecked = visible.length > 0 && checked.length === visible.length;

  function toggle(id: number) {
    setCheckedIds((ids) => (ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]));
  }

  function toggleAll() {
    setCheckedIds(allChecked ? [] : visible.map((row) => row.submission_id));
  }

  function openBatchConfirm() {
    open("committee-confirm", {
      data: {
        initialStage: 2,
        preselected: checked.map((row) => ({
          submission_id: row.submission_id,
          score: row.granted_score ?? 0,
          version: row.version,
          student_name: row.student_name,
          detail: row.detail,
        })),
        onSaved: refreshAll,
      },
    });
  }

  return (
    <>
      <PageMain compact>
        <div className="flex flex-col gap-gutter-md lg:gap-gutter-sm">
          <Breadcrumb items={["교사", "증빙 심사"]} />
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <PageTitle mobileTitle="증빙 심사 및 실적 등록" mobileCaption={formatTeacherCaption(user)}>
              증빙 심사
            </PageTitle>
            <div className="flex flex-wrap items-center gap-gutter-xs max-lg:hidden">
              <Button
                variant="secondary"
                size="sm"
                label="md"
                onClick={() => open("temp-item-create", { data: { onCreated: () => void refreshAll() } })}
                className="gap-gutter-xs"
              >
                <Icon name="note_add" className="text-[16px] text-primary" />
                임시 항목
              </Button>
              <Button
                variant="secondary"
                size="sm"
                label="md"
                onClick={() => open("record-register", { data: { onSaved: refreshAll } })}
                className="gap-gutter-xs"
              >
                <Icon name="add" className="text-[16px] text-primary" />
                임의 실적 등록
              </Button>
              <Button
                variant="secondary"
                size="sm"
                label="md"
                onClick={openBatchConfirm}
                className="gap-gutter-xs"
              >
                <Icon name="gavel" className="text-[16px] text-primary" />
                일괄 확정·심의
              </Button>
              {user?.role === "admin" ? (
                <>
                  <Button
                    variant="secondary"
                    size="sm"
                    label="md"
                    onClick={() =>
                      open("monthly-close" as never, {
                        data: { year, onClosed: refreshAll },
                      })
                    }
                    className="gap-gutter-xs"
                  >
                    <Icon name="lock" className="text-[16px] text-primary" />
                    월별 마감
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    label="md"
                    onClick={() =>
                      open("award-register" as never, {
                        data: { onSaved: refreshAll },
                      })
                    }
                    className="gap-gutter-xs"
                  >
                    <Icon name="workspace_premium" className="text-[16px] text-primary" />
                    공식 수여
                  </Button>
                </>
              ) : null}
            </div>
          </div>
          <SegmentedTabs
            label="심사 상태 탭"
            className="self-start"
            items={[
              { label: `심사 대기 ${countIn(0)}` },
              { label: `이의신청 ${countIn(1)}` },
              { label: `완료 ${countIn(2)}` },
            ]}
            onChange={setQueueIndex}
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
          aria-label="심사 목록 필터"
          className="flex lg:flex-wrap items-center gap-gutter-xs max-lg:overflow-x-auto"
        >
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
          <div className="relative flex-1 min-w-[160px] max-lg:hidden">
            <Icon
              name="search"
              className="text-[16px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
            />
            <input
              type="search"
              placeholder="학생 이름·제목"
              aria-label="학생 이름·제목 검색"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="w-full pl-8 pr-gutter-sm py-gutter-xs rounded-md border-0 bg-surface-container-lowest font-body text-body-sm text-on-surface placeholder:text-on-surface-variant"
            />
          </div>
        </section>

        <section aria-label={queue.label} className="lg:rounded-lg lg:overflow-hidden">
          <div className="flex flex-col gap-gutter-sm lg:hidden">
            {visible.map((submission) => (
              <ListCard
                key={submission.submission_id}
                dense
                title={submission.detail ?? submission.item_name ?? `#${submission.submission_id}`}
                caption={`${submission.student_name} · ${submission.area_name} · ${formatKstDate(submission.created_at)}`}
                trailing={
                  <Badge tone={submissionStatusTone(submission.status_code, submission.status)} size="sm">
                    {submission.status}
                  </Badge>
                }
                selected={submission.submission_id === selected?.submission_id}
                onSelect={() => {
                  setSelectedId(submission.submission_id);
                  scrollToPanel();
                }}
              />
            ))}
            {!loading && visible.length === 0 ? (
              <EmptyCard>조건에 맞는 증빙이 없습니다.</EmptyCard>
            ) : null}
          </div>

          <table className="w-full border-collapse text-left bg-surface-container-lowest max-lg:hidden">
            <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
              <tr>
                <th scope="col" className="pl-gutter-md pr-gutter-xs py-gutter-sm w-8">
                  {queueIndex === 0 ? (
                    <input
                      type="checkbox"
                      aria-label="전체 선택"
                      checked={allChecked}
                      onChange={toggleAll}
                      className="rounded border-outline-variant text-primary focus:ring-primary"
                    />
                  ) : null}
                </th>
                {columns.map((column) => (
                  <th
                    key={column.caption}
                    scope="col"
                    className={cn(
                      "px-gutter-xs py-gutter-sm font-label text-label-md text-on-surface-variant",
                      column.className,
                    )}
                  >
                    {column.caption}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {loading ? (
                <EmptyRow colSpan={7}>심사 목록을 불러오는 중...</EmptyRow>
              ) : visible.length === 0 ? (
                <EmptyRow colSpan={7}>조건에 맞는 증빙이 없습니다.</EmptyRow>
              ) : (
                visible.map((submission) => (
                  <SelectableRow
                    key={submission.submission_id}
                    selected={submission.submission_id === selected?.submission_id}
                    onSelect={() => setSelectedId(submission.submission_id)}
                  >
                    <td className="pl-gutter-md pr-gutter-xs py-gutter-sm">
                      {queueIndex === 0 ? (
                        <input
                          type="checkbox"
                          aria-label={`${submission.student_name} 선택`}
                          checked={checkedIds.includes(submission.submission_id)}
                          onChange={() => toggle(submission.submission_id)}
                          onClick={(event) => event.stopPropagation()}
                          className="rounded border-outline-variant text-primary focus:ring-primary"
                        />
                      ) : null}
                    </td>
                    <td className="px-gutter-xs py-gutter-sm font-body text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap">
                      {formatKstDate(submission.created_at).slice(5)}
                    </td>
                    <td className="px-gutter-xs py-gutter-sm font-body text-body-sm text-on-surface whitespace-nowrap tabular-nums">
                      {submission.student_name}
                    </td>
                    <td className="px-gutter-xs py-gutter-sm font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                      {submission.area_name} / {submission.item_name ?? "—"}
                    </td>
                    <td className="px-gutter-xs py-gutter-sm font-title text-title-md text-on-surface">
                      {submission.detail ?? submission.item_name ?? `#${submission.submission_id}`}
                    </td>
                    <td className="px-gutter-xs py-gutter-sm font-title text-title-md text-on-surface text-right tabular-nums whitespace-nowrap">
                      {submission.granted_score ?? "—"}
                    </td>
                    <td className="pl-gutter-xs pr-gutter-md py-gutter-sm whitespace-nowrap">
                      <Badge tone={submissionStatusTone(submission.status_code, submission.status)}>
                        {submission.status}
                      </Badge>
                    </td>
                  </SelectableRow>
                ))
              )}
            </tbody>
          </table>
        </section>

        {checked.length > 0 ? (
          <div
            role="region"
            aria-label="선택 항목 일괄 작업"
            className="rounded-full bg-primary-container text-on-primary-container px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-md max-lg:hidden"
          >
            <span className="font-title text-title-md tabular-nums">{checked.length} 건 선택됨</span>
            <button
              type="button"
              onClick={openBatchConfirm}
              className="px-gutter-lg py-gutter-xs min-h-9 rounded-md bg-secondary-container text-on-secondary-container font-label text-label-lg whitespace-nowrap"
            >
              2단계 일괄 확정 다이얼로그 열기
            </button>
          </div>
        ) : null}

        <Fab
          icon="add"
          label="실적 등록"
          dialog="record-register"
          dialogData={{ onSaved: refreshAll }}
        />
      </PageMain>

      {selected ? (
        <ReviewPanel
          key={`${selected.submission_id}-${selected.version}`}
          ref={panelRef}
          submission={selected}
          detail={detail?.submission_id === selected.submission_id ? detail : null}
          onSaved={refreshAll}
        />
      ) : null}
    </>
  );
}

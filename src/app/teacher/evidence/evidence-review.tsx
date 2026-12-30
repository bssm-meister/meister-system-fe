"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  formatKstDate,
  formatScore,
  submissionStatusText,
  submissionStatusTone,
} from "@/lib/certification";
import { ErrorNotice } from "@/components/ui/error-notice";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";
import type { CommitteeConfirmData } from "@/components/dialogs/committee-confirm-dialog";
import { useDialog } from "@/components/dialogs/dialog-provider";
import type { EvidenceReviewData } from "@/components/dialogs/evidence-review-dialog";
import { PageMain, PageTitle, SidePanel } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Fab } from "@/components/ui/fab";
import { Icon } from "@/components/ui/icon";
import { EmptyCard, ListCard } from "@/components/ui/list-card";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { EmptyRow, SelectableRow } from "@/components/ui/table-rows";
import { useAcademicYear } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useDataChanged } from "@/lib/data-events";
import { useUrlTab } from "@/lib/hooks/use-url-tab";
import { useUnloadWarning } from "@/lib/hooks/use-unload-warning";
import { DoneNotice } from "../form-parts";
import { useMaxScores } from "./scores";
import {
  emptyReviewDraft,
  hasReviewInput,
  SubmissionReview,
  type ReviewDraft,
} from "./submission-review";
import {
  loadReviewed,
  loadReviewQueue,
  submissionTitle,
  type SubmissionItem,
} from "./submissions";

/** 주소에 쓰는 탭 이름. 아래 번호와 순서가 같다. */
const tabParams = ["pending", "appeal", "reviewed"];
const PENDING = 0;
const APPEAL = 1;
const REVIEWED = 2;

const emptyTexts = [
  "심사를 기다리는 증빙이 없습니다. 학생이 제출하면 여기에 나타납니다.",
  "심사할 이의신청이 없습니다.",
  "아직 심사를 마친 증빙이 없습니다.",
];

const headClass = "px-gutter-sm py-gutter-sm font-label text-label-md text-on-surface-variant whitespace-nowrap";
const cellClass = "px-gutter-sm py-gutter-sm";
const filterClass =
  "min-h-10 rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface";

export function EvidenceReview() {
  const { year } = useAcademicYear();
  const { open } = useDialog();
  const maxScores = useMaxScores();

  const [tab, setTab] = useUrlTab(tabParams);
  const [area, setArea] = useState("");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [checkedIds, setCheckedIds] = useState<number[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  /** 심사하다 만 내용. 다른 증빙을 보고 돌아와도 남아 있다. */
  const [drafts, setDrafts] = useState<Record<number, ReviewDraft>>({});
  const panelTitleRef = useRef<HTMLHeadingElement>(null);

  const queue = useKeyedLoad(`review-queue:${year}`, () => loadReviewQueue(year));
  // 심사를 마친 증빙은 계속 쌓이므로 그 탭을 열었을 때만 불러온다.
  const reviewed = useKeyedLoad(`reviewed:${year}:${tab === REVIEWED}`, async () =>
    tab === REVIEWED ? loadReviewed(year) : { items: [], truncated: false },
  );
  useDataChanged("submissions", () => {
    queue.reload();
    if (tab === REVIEWED) reviewed.reload();
  });

  const list = tab === REVIEWED ? reviewed : queue;
  const rows: SubmissionItem[] =
    (tab === PENDING
      ? queue.data?.pending
      : tab === APPEAL
        ? queue.data?.appeals
        : reviewed.data?.items) ?? [];
  const areaOptions = [...new Set(rows.map((row) => row.area_name))];
  const activeArea = areaOptions.includes(area) ? area : "";
  const keyword = query.trim().toLowerCase();
  const visible = rows.filter(
    (row) =>
      (!activeArea || row.area_name === activeArea) &&
      (!keyword ||
        `${row.student_name} ${row.student_number ?? ""} ${row.detail ?? ""} ${row.item_name ?? ""}`
          .toLowerCase()
          .includes(keyword)),
  );
  const emptyText = rows.length > 0 ? "조건에 맞는 증빙이 없습니다. 영역이나 검색어를 바꿔 보세요." : emptyTexts[tab];

  const selected = visible.find((row) => row.submission_id === selectedId) ?? visible[0] ?? null;
  const checked =
    tab === PENDING ? visible.filter((row) => checkedIds.includes(row.submission_id)) : [];
  const isDrafting = (row: SubmissionItem) =>
    tab === PENDING && hasReviewInput(drafts[row.submission_id]);
  useUnloadWarning(
    (queue.data?.pending ?? []).some((row) => hasReviewInput(drafts[row.submission_id])),
  );
  const allChecked = visible.length > 0 && checked.length === visible.length;

  function openBatchConfirm() {
    const data: CommitteeConfirmData = {
      submissionIds: checked.map((row) => row.submission_id),
      onDone: (message) => {
        setCheckedIds([]);
        setNotice(message);
      },
    };
    open("committee-confirm", { data });
  }

  /** 처리한 증빙은 곧 목록에서 빠지므로 다음 증빙으로 넘어간다. */
  function handleDone(submission: SubmissionItem, message: string, stays = false) {
    const id = submission.submission_id;
    setNotice(message);
    setDrafts((prev) => ({ ...prev, [id]: emptyReviewDraft }));
    if (stays) return;

    const index = visible.findIndex((row) => row.submission_id === id);
    const next = visible[index + 1] ?? visible[index - 1] ?? null;
    // 누른 버튼이 사라진 뒤에 초점을 옮겨야 하므로 화면을 바로 바꾼다.
    flushSync(() => {
      // 저장하는 사이 다른 증빙을 골랐으면 그대로 둔다.
      setSelectedId((current) =>
        current === null || current === id ? (next?.submission_id ?? null) : current,
      );
    });
    if (document.activeElement === document.body) panelTitleRef.current?.focus();
  }

  function openReview(submission: SubmissionItem) {
    const data: EvidenceReviewData = { submission, onDone: setNotice };
    open("evidence-review", { data });
  }

  return (
    <>
      <PageMain compact>
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <PageTitle>증빙 심사</PageTitle>
          <Button
            variant="secondary"
            size="compact"
            label="md"
            onClick={openBatchConfirm}
            className="gap-gutter-xs"
          >
            <Icon name="gavel" className="text-[16px] text-primary" />
            일괄 확정·위원회 심의
          </Button>
        </div>
        <SegmentedTabs
          label="심사 상태"
          className="self-start"
          mobile="fill"
          selectedIndex={tab}
          items={[
            { label: "심사 대기", count: queue.data?.pending.length.toString() },
            { label: "이의신청", count: queue.data?.appeals.length.toString() },
            { label: "심사 완료" },
          ]}
          onChange={setTab}
        />

        {notice ? <DoneNotice message={notice} onClose={() => setNotice(null)} /> : null}
        {list.error ? <ErrorNotice onRetry={list.reload}>{list.error}</ErrorNotice> : null}
        {list.data?.truncated ? (
          <p role="note" className="font-body text-body-sm text-on-surface-variant">
            증빙이 너무 많아 일부만 불러왔습니다. 화면의 개수는 실제보다 적을 수 있습니다.
          </p>
        ) : null}

        <section aria-label="목록 좁히기" className="flex flex-wrap items-center gap-gutter-xs">
          <select
            aria-label="인증 영역"
            className={cn(filterClass, "pl-gutter-sm pr-gutter-xl max-lg:w-full")}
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
          <div className="relative flex-1 min-w-[160px]">
            <Icon
              name="search"
              className="text-[16px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
            />
            <input
              type="search"
              placeholder="학생 이름·학번·제목 검색"
              aria-label="학생 이름·학번·제목 검색"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className={cn(filterClass, "w-full pl-8 pr-gutter-sm placeholder:text-on-surface-variant")}
            />
          </div>
          <span className="font-label text-label-md text-on-surface-variant">
            {tab === REVIEWED ? "최근에 낸 순서" : "먼저 낸 순서"}
          </span>
        </section>

        {list.isLoading ? (
          <p role="status" className="py-gutter-xl text-center font-body text-body-md text-on-surface-variant">
            증빙 목록을 불러오는 중...
          </p>
        ) : list.data ? (
          <section aria-label="증빙 목록" className="lg:rounded-lg lg:overflow-hidden">
            <div className="flex flex-col gap-gutter-sm lg:hidden">
              {visible.map((submission) => (
                <ListCard
                  key={submission.submission_id}
                  dense
                  title={submissionTitle(submission)}
                  caption={`${submission.student_name} · ${submission.area_name} · ${formatKstDate(submission.created_at)}${submission.reviewer_name ? ` · 승인자: ${submission.reviewer_name}` : ""}`}
                  trailing={
                    <Badge
                      tone={submissionStatusTone(submission.status_code, submission.status)}
                      size="sm"
                    >
                      {submissionStatusText(submission.status_code, submission.status)}
                    </Badge>
                  }
                  onSelect={() => openReview(submission)}
                />
              ))}
              {visible.length === 0 ? <EmptyCard>{emptyText}</EmptyCard> : null}
            </div>

            <table className="w-full border-collapse text-left bg-surface-container-lowest max-lg:hidden">
              <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                <tr>
                  {tab === PENDING ? (
                    <th scope="col" className="pl-gutter-md py-gutter-sm w-8">
                      <input
                        type="checkbox"
                        aria-label="보이는 증빙 모두 선택"
                        checked={allChecked}
                        onChange={() =>
                          setCheckedIds(allChecked ? [] : visible.map((row) => row.submission_id))
                        }
                        className="rounded-xs border-outline-variant text-primary focus:ring-primary"
                      />
                    </th>
                  ) : null}
                  <th scope="col" className={headClass}>
                    제출일
                  </th>
                  <th scope="col" className={headClass}>
                    학생
                  </th>
                  <th scope="col" className={cn(headClass, "w-full")}>
                    증빙
                  </th>
                  {tab === PENDING ? null : (
                    <th scope="col" className={cn(headClass, "text-right")}>
                      인정 점수
                    </th>
                  )}
                  <th scope="col" className={headClass}>
                    상태
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30">
                {visible.length === 0 ? <EmptyRow colSpan={5}>{emptyText}</EmptyRow> : null}
                {visible.map((submission) => (
                  <SelectableRow
                    key={submission.submission_id}
                    selected={submission.submission_id === selected?.submission_id}
                    onSelect={() => {
                      setSelectedId(submission.submission_id);
                      setNotice(null);
                    }}
                  >
                    {tab === PENDING ? (
                      <td className="pl-gutter-md py-gutter-sm">
                        <input
                          type="checkbox"
                          aria-label={`${submission.student_name} ${submissionTitle(submission)} 선택`}
                          checked={checkedIds.includes(submission.submission_id)}
                          onChange={() =>
                            setCheckedIds((ids) =>
                              ids.includes(submission.submission_id)
                                ? ids.filter((id) => id !== submission.submission_id)
                                : [...ids, submission.submission_id],
                            )
                          }
                          onClick={(event) => event.stopPropagation()}
                          className="rounded-xs border-outline-variant text-primary focus:ring-primary"
                        />
                      </td>
                    ) : null}
                    <td className={cn(cellClass, "font-body text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap")}>
                      {formatKstDate(submission.created_at).slice(5)}
                    </td>
                    <td className={cn(cellClass, "font-body text-body-sm text-on-surface tabular-nums whitespace-nowrap")}>
                      {submission.student_name}
                      {submission.student_number ? (
                        <span className="text-on-surface-variant"> {submission.student_number}</span>
                      ) : null}
                    </td>
                    <td className={cellClass}>
                      <div className="font-title text-title-md text-on-surface">
                        {submissionTitle(submission)}
                        {submission.granted_score !== null && tab !== PENDING
                          ? ` (${formatScore(submission.granted_score)})`
                          : ""}
                      </div>
                      <div className="font-body text-body-sm text-on-surface-variant">
                        {submission.area_name} · {submission.item_name ?? "항목 미지정"}
                        {submission.achieved_value ? ` · ${submission.achieved_value}` : ""}
                      </div>
                    </td>
                    {tab === PENDING ? null : (
                      <td className={cn(cellClass, "font-title text-title-md text-on-surface text-right tabular-nums whitespace-nowrap")}>
                        {formatScore(submission.granted_score)}
                      </td>
                    )}
                    <td className={cn(cellClass, "whitespace-nowrap")}>
                      <Badge tone={submissionStatusTone(submission.status_code, submission.status)}>
                        {submissionStatusText(submission.status_code, submission.status)}
                      </Badge>
                      {submission.reviewer_name ? (
                        <div className="mt-1 font-label text-label-md text-on-surface-variant">
                          승인자: {submission.reviewer_name}
                        </div>
                      ) : null}
                      {isDrafting(submission) ? (
                        <div className="mt-1 font-label text-label-md text-primary">심사 작성 중</div>
                      ) : null}
                    </td>
                  </SelectableRow>
                ))}
              </tbody>
            </table>
          </section>
        ) : null}

        {checked.length > 0 ? (
          <div
            role="region"
            aria-label="선택한 증빙 일괄 처리"
            className="sticky bottom-gutter-md rounded-md bg-primary-container text-on-primary-container px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-md max-lg:hidden"
          >
            <span className="font-title text-title-md tabular-nums">{checked.length}건 선택됨</span>
            <Button variant="neutral" size="compact" onClick={openBatchConfirm}>
              선택한 증빙 일괄 확정
            </Button>
          </div>
        ) : null}

        <Fab icon="add" label="실적 등록" dialog="record-register" />
      </PageMain>

      {selected ? (
        <SidePanel
          key={selected.submission_id}
          label="선택한 증빙"
          className="lg:w-[312px] xl:w-[380px] max-lg:hidden"
        >
          <div className="flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                {selected.student_name} {selected.student_number}
              </span>
              <h2
                ref={panelTitleRef}
                tabIndex={-1}
                className="font-headline text-headline-md text-on-surface text-balance outline-hidden"
              >
                {submissionTitle(selected)}
              </h2>
            </div>
            <SubmissionReview
              submission={selected}
              maxScores={maxScores}
              draft={drafts[selected.submission_id] ?? emptyReviewDraft}
              onDraftChange={(patch) =>
                setDrafts((prev) => ({
                  ...prev,
                  [selected.submission_id]: {
                    ...(prev[selected.submission_id] ?? emptyReviewDraft),
                    ...patch,
                  },
                }))
              }
              onDone={(message, stays) => handleDone(selected, message, stays)}
            />
          </div>
        </SidePanel>
      ) : null}
    </>
  );
}

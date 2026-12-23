"use client";

import { useState } from "react";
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
import { cn } from "@/lib/cn";
import { teacherCaption } from "../class-info";
import { ReviewPanel } from "./review-panel";
import {
  initialSubmissions,
  pendingStatuses,
  statusTones,
  unlistedPendingCount,
  type Submission,
  type SubmissionStatus,
} from "./submissions";

const columns = [
  { caption: "제출일", className: "whitespace-nowrap" },
  { caption: "학생", className: "whitespace-nowrap" },
  { caption: "영역 / 항목", className: "whitespace-nowrap" },
  { caption: "제목" },
  { caption: "권장", className: "text-right whitespace-nowrap" },
  { caption: "상태", className: "pr-gutter-md whitespace-nowrap" },
];

const queues: Array<{ label: string; includes: (status: SubmissionStatus) => boolean }> = [
  { label: "심사 대기 목록", includes: (status) => pendingStatuses.includes(status) },
  { label: "이의신청 목록", includes: (status) => status === "이의신청" },
  {
    label: "심사 완료 목록",
    includes: (status) => !pendingStatuses.includes(status) && status !== "이의신청",
  },
];

const filterClass =
  "shrink-0 max-lg:h-9 px-gutter-sm py-gutter-xs rounded-sm lg:rounded-md border border-outline-variant lg:border-0 bg-surface-container-lowest font-label lg:font-body text-label-md lg:text-body-sm text-on-surface focus:ring-2 focus:ring-primary/40";

const checkboxClass =
  "rounded-xs lg:rounded border-outline lg:border-outline-variant text-primary focus:ring-primary";

export function EvidenceReview() {
  const [submissions, setSubmissions] = useState(initialSubmissions);
  const [queueIndex, setQueueIndex] = useState(0);
  const [area, setArea] = useState("");
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState("toeic");
  const [checkedIds, setCheckedIds] = useState(["toeic", "linux"]);

  const { panelRef, scrollToPanel } = usePanelScroll();

  const queue = queues[queueIndex];
  const countIn = (index: number) =>
    submissions.filter((submission) => queues[index].includes(submission.status)).length;
  const visible = submissions.filter(
    (submission) =>
      queue.includes(submission.status) &&
      (!area || submission.area === area) &&
      (queueIndex > 0 || !status || submission.status === status) &&
      `${submission.student} ${submission.title}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const selected = visible.find(({ id }) => id === selectedId) ?? visible[0];
  // 일괄 작업은 심사 대기 목록에서 지금 보이는 항목에만 적용한다.
  const checked = queueIndex === 0 ? visible.filter(({ id }) => checkedIds.includes(id)) : [];
  const allChecked = visible.length > 0 && checked.length === visible.length;

  function toggle(id: string) {
    setCheckedIds((ids) =>
      ids.includes(id) ? ids.filter((checkedId) => checkedId !== id) : [...ids, id],
    );
  }

  function toggleAll() {
    setCheckedIds(allChecked ? [] : visible.map(({ id }) => id));
  }

  function decide(ids: string[], next: SubmissionStatus, score?: number) {
    setSubmissions((current) =>
      current.map((submission) =>
        ids.includes(submission.id)
          ? {
              ...submission,
              status: next,
              score: next === "인정완료" ? (score ?? submission.suggested) : undefined,
            }
          : submission,
      ),
    );
    setCheckedIds((current) => current.filter((id) => !ids.includes(id)));
  }

  function selectNext() {
    const index = visible.findIndex(({ id }) => id === selected?.id);
    const next = visible[(index + 1) % visible.length];
    if (next) setSelectedId(next.id);
  }

  function decideSelected(next: SubmissionStatus, score?: number) {
    selectNext();
    decide([selected.id], next, score);
  }

  const checkbox = (submission: Submission, className?: string) => (
    <input
      type="checkbox"
      aria-label={`${submission.student} ${submission.title} 선택`}
      checked={checkedIds.includes(submission.id)}
      onChange={() => toggle(submission.id)}
      onClick={(event) => event.stopPropagation()}
      className={cn(checkboxClass, className)}
    />
  );

  return (
    <>
      <PageMain compact>
        <div className="flex flex-col gap-gutter-md lg:gap-gutter-sm">
          <Breadcrumb items={["교사", "증빙 심사"]} />
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <PageTitle mobileTitle="증빙 심사 및 실적 등록" mobileCaption={teacherCaption}>
              증빙 심사
            </PageTitle>
            <div className="flex flex-wrap items-center gap-gutter-xs max-lg:hidden">
              <Button variant="secondary" size="sm" label="md" dialog="volunteer-import">
                Excel 업로드 (위임)
              </Button>
              <Button
                variant="secondary"
                size="sm"
                label="md"
                dialog="temp-item-create"
                className="gap-gutter-xs"
              >
                <Icon name="note_add" className="text-[16px] text-primary" />
                임시 항목
              </Button>
              <Button
                variant="secondary"
                size="sm"
                label="md"
                dialog="record-register"
                className="gap-gutter-xs"
              >
                <Icon name="add" className="text-[16px] text-primary" />
                임의 실적 등록
              </Button>
            </div>
          </div>
          <SegmentedTabs
            label="심사 상태 탭"
            className="self-start"
            items={[
              { label: `심사 대기 ${countIn(0) + unlistedPendingCount}` },
              { label: `이의신청 ${countIn(1)}` },
              { label: "완료" },
              { label: "일괄 확정·심의", dialog: "committee-confirm" },
            ]}
            onChange={setQueueIndex}
          />
        </div>
        <section
          aria-label="심사 목록 필터"
          className="flex lg:flex-wrap items-center gap-gutter-xs max-lg:overflow-x-auto"
        >
          <select aria-label="학급 필터" className={filterClass} defaultValue="학급 2학년 1반">
            <option>학급 2학년 1반</option>
            <option>전체 학급</option>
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
            <option>기초학력</option>
          </select>
          {queueIndex === 0 ? (
            <select
              aria-label="상태 필터"
              className={filterClass}
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="">제출완료·검토중</option>
              <option>제출완료</option>
              <option>검토중</option>
            </select>
          ) : null}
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
              className="w-full pl-8 pr-gutter-sm py-gutter-xs rounded-md border-0 bg-surface-container-lowest font-body text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:ring-2 focus:ring-primary/40"
            />
          </div>
        </section>
        {checked.length > 0 ? (
          <div
            role="region"
            aria-label="선택 항목 일괄 작업"
            className="rounded-md bg-primary-soft border border-primary/25 p-gutter-sm flex flex-col gap-gutter-sm lg:hidden"
          >
            <div className="flex items-center justify-between text-on-primary-soft">
              <span className="font-label text-label-lg tabular-nums">
                {checked.length}건 선택됨
              </span>
              <button
                type="button"
                onClick={() => setCheckedIds([])}
                className="font-label text-label-md text-primary hover:underline"
              >
                선택 해제
              </button>
            </div>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <Button
                variant="secondary"
                size="sm"
                label="md"
                className="rounded-sm! border-primary! text-primary!"
                onClick={() =>
                  decide(
                    checked.map(({ id }) => id),
                    "재제출요청",
                  )
                }
              >
                재제출 요청
              </Button>
              <Button
                variant="neutral"
                size="sm"
                label="md"
                className="rounded-sm!"
                onClick={() =>
                  decide(
                    checked.map(({ id }) => id),
                    "인정완료",
                  )
                }
              >
                권장 점수로 일괄 승인
              </Button>
            </div>
          </div>
        ) : null}
        <section aria-label={queue.label} className="lg:rounded-lg lg:overflow-hidden">
          <div className="flex flex-col gap-gutter-sm lg:hidden">
            {visible.map((submission) => (
              <ListCard
                key={submission.id}
                dense
                title={submission.title}
                caption={`${submission.student} · ${submission.area} · 2026.${submission.submittedAt}`}
                leading={
                  queueIndex === 0
                    ? checkbox(submission, "w-4 h-4 mt-1 self-start shrink-0")
                    : undefined
                }
                trailing={
                  <Badge tone={statusTones[submission.status]} size="sm">
                    {submission.status}
                  </Badge>
                }
                selected={submission === selected}
                onSelect={() => {
                  setSelectedId(submission.id);
                  scrollToPanel();
                }}
              />
            ))}
            {visible.length === 0 ? <EmptyCard>조건에 맞는 증빙이 없습니다.</EmptyCard> : null}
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
                      className={checkboxClass}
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
              {visible.map((submission) => (
                <SelectableRow
                  key={submission.id}
                  selected={submission === selected}
                  onSelect={() => setSelectedId(submission.id)}
                >
                  <td className="pl-gutter-md pr-gutter-xs py-gutter-sm">
                    {queueIndex === 0 ? checkbox(submission) : null}
                  </td>
                  <td className="px-gutter-xs py-gutter-sm font-body text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap">
                    {submission.submittedAt}
                  </td>
                  <td className="px-gutter-xs py-gutter-sm font-body text-body-sm text-on-surface whitespace-nowrap tabular-nums">
                    {submission.student}
                  </td>
                  <td className="px-gutter-xs py-gutter-sm font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                    {submission.area} / {submission.item}
                  </td>
                  <td className="px-gutter-xs py-gutter-sm font-title text-title-md text-on-surface">
                    {submission.title}
                  </td>
                  <td className="px-gutter-xs py-gutter-sm font-title text-title-md text-on-surface text-right tabular-nums whitespace-nowrap">
                    {submission.suggested}
                  </td>
                  <td className="pl-gutter-xs pr-gutter-md py-gutter-sm whitespace-nowrap">
                    <Badge tone={statusTones[submission.status]}>{submission.status}</Badge>
                  </td>
                </SelectableRow>
              ))}
              {visible.length === 0 ? (
                <EmptyRow colSpan={7}>조건에 맞는 증빙이 없습니다.</EmptyRow>
              ) : null}
            </tbody>
          </table>
        </section>
        {checked.length > 0 ? (
          <div
            role="region"
            aria-label="선택 항목 일괄 작업"
            className="rounded-full bg-primary-container text-on-primary-container px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-md max-lg:hidden"
          >
            <span className="font-title text-title-md tabular-nums">
              {checked.length} 건 선택됨
            </span>
            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() =>
                  decide(
                    checked.map(({ id }) => id),
                    "재제출요청",
                  )
                }
                className="px-gutter-md py-gutter-xs rounded-md font-label text-label-lg text-on-primary-container hover:bg-surface-container-lowest/20 transition-colors duration-state-change whitespace-nowrap"
              >
                재제출 요청
              </button>
              <button
                type="button"
                onClick={() =>
                  decide(
                    checked.map(({ id }) => id),
                    "인정완료",
                  )
                }
                className="px-gutter-lg py-gutter-xs min-h-9 rounded-md bg-secondary-container text-on-secondary-container font-label text-label-lg hover:bg-secondary-container/80 transition-colors duration-state-change whitespace-nowrap"
              >
                권장 점수로 일괄 승인
              </button>
            </div>
          </div>
        ) : null}
        <Fab icon="add" label="실적 등록" dialog="record-register" />
      </PageMain>
      {selected ? (
        <ReviewPanel
          key={selected.id}
          ref={panelRef}
          submission={selected}
          onDecide={decideSelected}
          onNext={visible.length > 1 ? selectNext : undefined}
        />
      ) : null}
    </>
  );
}

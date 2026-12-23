"use client";

import { useState } from "react";
import type { DeleteConfirmData } from "@/components/dialogs/delete-confirm-dialog";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageMain, PageTitle } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { EmptyCard } from "@/components/ui/list-card";
import { EmptyRow } from "@/components/ui/table-rows";
import { cn } from "@/lib/cn";
import { formatPoints, kindTextClass, kindTone, type PointRecord } from "@/lib/points";
import { teacherCaption } from "../class-info";
import type { Student } from "../students/students";
import { GrantForm } from "./grant-form";
import { initialRecords, MY_NAME, type Rule } from "./records";

const columns: Array<{ caption: string; className?: string }> = [
  { caption: "발생일" },
  { caption: "학생" },
  { caption: "구분" },
  { caption: "생활규정 항목" },
  { caption: "점수", className: "text-right" },
  { caption: "부여 교사" },
];

const filterClass =
  "shrink-0 min-h-9 lg:min-h-10 pl-gutter-sm lg:pl-gutter-md pr-gutter-xl py-gutter-xs rounded-sm lg:rounded-md border border-outline-variant lg:border-outline-variant/50 bg-surface-container-lowest font-label text-label-md lg:text-label-lg text-on-surface tabular-nums focus:outline-hidden focus:ring-2 focus:ring-primary/40";

const cellClass = "px-gutter-sm py-gutter-sm whitespace-nowrap";

/** 수정과 삭제는 부여한 교사 본인만 할 수 있다. */
function isMine(record: PointRecord) {
  return record.grantedBy.startsWith(MY_NAME);
}

function shortDate(date: string) {
  return date.slice("2026.".length);
}

export function PointsWorkspace() {
  const [records, setRecords] = useState(initialRecords);
  const [mineOnly, setMineOnly] = useState(false);
  const [kind, setKind] = useState("");
  const [query, setQuery] = useState("");
  const { open } = useDialog();

  const visible = records.filter(
    (record) =>
      (!mineOnly || isMine(record)) &&
      (!kind || record.kind === kind) &&
      `${record.name} ${record.studentId} ${record.item}`.includes(query.trim()),
  );

  function grant(targets: Student[], rule: Rule, date: string) {
    const added = targets.map((student, index) => ({
      id: `r${records.length + index + 1}-${student.id}`,
      date,
      name: student.name,
      studentId: student.id,
      kind: rule.kind,
      item: rule.item,
      points: rule.points,
      grantedBy: `${MY_NAME}·정담임`,
    }));
    setRecords((current) =>
      [...added, ...current].toSorted((a, b) => b.date.localeCompare(a.date)),
    );
  }

  function edit(record: PointRecord) {
    open("points-edit", {
      data: record,
      onSubmit: (form) => {
        const points = Number(String(form.get("points")).replace(/\D/g, ""));
        const date = String(form.get("date"));
        setRecords((current) =>
          current
            .map((item) => (item.id === record.id ? { ...item, points, date } : item))
            .toSorted((a, b) => b.date.localeCompare(a.date)),
        );
      },
    });
  }

  function remove(record: PointRecord) {
    const data: DeleteConfirmData = {
      target: `${record.name} ${record.studentId} · ${record.item} ${formatPoints(record.kind, record.points)}점`,
    };
    open("delete-confirm", {
      data,
      onSubmit: () => setRecords((current) => current.filter(({ id }) => id !== record.id)),
    });
  }

  return (
    <PageMain>
      <div className="flex flex-col gap-gutter-sm">
        <Breadcrumb items={["교사", "상벌점 관리"]} />
        <div className="flex items-end lg:items-center justify-between gap-gutter-sm lg:gap-gutter-md">
          <PageTitle mobileCaption={teacherCaption}>상벌점 관리</PageTitle>
          <Button
            variant="secondary"
            size="compact"
            aria-pressed={mineOnly}
            onClick={() => setMineOnly((value) => !value)}
            className="shrink-0 gap-gutter-xs whitespace-nowrap max-lg:min-h-9 max-lg:rounded-sm max-lg:px-gutter-sm max-lg:text-label-md aria-pressed:border-primary/40 aria-pressed:bg-primary-soft aria-pressed:text-primary"
          >
            <Icon name="person" className="text-[16px] lg:text-[18px] text-primary" />
            내가 부여한 내역만
          </Button>
        </div>
      </div>
      <div className="flex max-lg:flex-col lg:items-start gap-gutter-md">
        <div className="flex-1 min-w-0 flex flex-col gap-gutter-md lg:gap-gutter-sm">
          <div className="flex max-lg:flex-col lg:flex-wrap lg:items-center gap-gutter-sm">
            <div className="flex items-center gap-gutter-xs lg:gap-gutter-sm max-lg:overflow-x-auto">
              <select aria-label="학급 필터" className={filterClass} defaultValue="2-1">
                <option value="2-1">학급 2학년 1반</option>
                <option value="all">전체 학급</option>
              </select>
              <select
                aria-label="구분 필터"
                className={filterClass}
                value={kind}
                onChange={(event) => setKind(event.target.value)}
              >
                <option value="">구분 전체</option>
                <option value="상점">상점</option>
                <option value="벌점">벌점</option>
              </select>
              <select aria-label="기간 필터" className={filterClass} defaultValue="2026-09-11">
                <option value="2026-09-11">기간 2026.09 – 2026.11</option>
                <option value="2026-all">2026학년도 전체</option>
              </select>
            </div>
            <div className="relative lg:flex-1 lg:min-w-[160px]">
              <Icon
                name="search"
                className="text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
              />
              <input
                type="search"
                placeholder="학생·규정 항목"
                aria-label="학생·규정 항목"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="w-full min-h-10 pl-9 pr-gutter-sm py-gutter-xs rounded-sm lg:rounded-md border border-outline-variant lg:border-outline-variant/50 bg-surface-container-lowest font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:ring-2 focus:ring-primary/40"
              />
            </div>
          </div>
          <section aria-label="상벌점 내역">
            <ul className="flex flex-col gap-gutter-sm lg:hidden">
              {visible.map((record) => (
                <li
                  key={record.id}
                  className="rounded-md bg-surface-container-lowest border border-outline-variant/60 p-gutter-md flex flex-col gap-gutter-xs"
                >
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <div className="flex flex-col min-w-0">
                      <span className="font-label text-label-lg text-on-surface truncate">
                        {record.name} {record.studentId} · {record.item}
                      </span>
                      <span className="font-body text-body-sm text-on-surface-variant tabular-nums truncate">
                        {shortDate(record.date)} · {record.grantedBy}
                      </span>
                    </div>
                    <div className="flex items-center gap-gutter-xs shrink-0">
                      <span
                        className={cn(
                          "font-title text-title-md tabular-nums",
                          kindTextClass[record.kind],
                        )}
                      >
                        {formatPoints(record.kind, record.points)}
                      </span>
                      <Badge tone={kindTone[record.kind]} size="sm">
                        {record.kind}
                      </Badge>
                    </div>
                  </div>
                  {isMine(record) ? (
                    <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs border-t border-outline-variant/30">
                      <RecordActions
                        record={record}
                        onEdit={() => edit(record)}
                        onRemove={() => remove(record)}
                      />
                    </div>
                  ) : null}
                </li>
              ))}
              {visible.length === 0 ? (
                <li>
                  <EmptyCard>조건에 맞는 내역이 없습니다.</EmptyCard>
                </li>
              ) : null}
            </ul>
            <div className="bg-surface-container-lowest rounded-lg overflow-hidden max-lg:hidden">
              <table className="w-full border-collapse text-left">
                <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                  <tr>
                    {columns.map((column) => (
                      <th
                        key={column.caption}
                        scope="col"
                        className={cn(
                          cellClass,
                          "font-label text-label-md text-on-surface-variant",
                          column.className,
                        )}
                      >
                        {column.caption}
                      </th>
                    ))}
                    <th scope="col" className={cellClass}>
                      <span className="sr-only">작업</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/30 font-body text-body-md text-on-surface-variant">
                  {visible.map((record) => (
                    <tr
                      key={record.id}
                      className="hover:bg-surface-container-low/40 transition-colors duration-state-change"
                    >
                      <td className={cn(cellClass, "tabular-nums")}>{shortDate(record.date)}</td>
                      <td className={cellClass}>
                        <div className="flex items-center gap-gutter-xs">
                          <span className="font-title text-title-md text-on-surface">
                            {record.name}
                          </span>
                          <span className="font-label text-label-md tabular-nums">
                            {record.studentId}
                          </span>
                        </div>
                      </td>
                      <td className={cellClass}>
                        <Badge tone={kindTone[record.kind]}>{record.kind}</Badge>
                      </td>
                      <td className={cn(cellClass, "text-on-surface")}>{record.item}</td>
                      <td
                        className={cn(
                          cellClass,
                          "text-right font-title text-title-md tabular-nums",
                          kindTextClass[record.kind],
                        )}
                      >
                        {formatPoints(record.kind, record.points)}
                      </td>
                      <td className={cn(cellClass, isMine(record) && "text-on-surface")}>
                        {record.grantedBy}
                      </td>
                      <td className={cn(cellClass, "text-right")}>
                        {isMine(record) ? (
                          <div className="inline-flex items-center gap-gutter-xs">
                            <RecordActions
                              record={record}
                              onEdit={() => edit(record)}
                              onRemove={() => remove(record)}
                            />
                          </div>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                  {visible.length === 0 ? (
                    <EmptyRow colSpan={columns.length + 1}>조건에 맞는 내역이 없습니다.</EmptyRow>
                  ) : null}
                </tbody>
              </table>
            </div>
          </section>
          <p className="font-body text-body-sm text-on-surface-variant lg:px-gutter-xs text-pretty">
            수정·삭제는 부여한 교사 본인만 할 수 있습니다. 부여 교사가 삭제된 내역은 관리자가
            처리합니다.
          </p>
        </div>
        <GrantForm onGrant={grant} />
      </div>
    </PageMain>
  );
}

type RecordActionsProps = { record: PointRecord; onEdit: () => void; onRemove: () => void };

function RecordActions({ record, onEdit, onRemove }: RecordActionsProps) {
  const target = `${record.name} ${record.item}`;
  const className =
    "lg:px-1.5 lg:py-1 rounded-sm font-label text-label-md transition-colors duration-state-change max-lg:hover:underline focus-visible:outline-2 outline-primary";

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`${target} 수정`}
        onClick={onEdit}
        className={cn(className, "text-primary lg:hover:bg-primary-soft")}
      >
        수정
      </button>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`${target} 삭제`}
        onClick={onRemove}
        className={cn(className, "text-error lg:hover:bg-error-container")}
      >
        삭제
      </button>
    </>
  );
}

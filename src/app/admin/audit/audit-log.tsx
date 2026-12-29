"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { ErrorNotice } from "@/components/ui/error-notice";
import { PageTitle } from "@/components/shell/page-layout";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { EmptyCard, ListCard } from "@/components/ui/list-card";
import { Switch } from "@/components/ui/switch";
import { EmptyRow, SelectableRow } from "@/components/ui/table-rows";
import { adminApi, ApiError, type PageMetadata } from "@/lib/api";
import { auditActionLabel } from "@/lib/audit-labels";
import { cn } from "@/lib/cn";
import { useLatestRequest } from "@/lib/hooks/use-latest-request";

type AuditEntry = {
  log_id: number;
  actor_uuid?: string | null;
  actor_id?: string | null;
  actor_name?: string | null;
  actor_role?: string | null;
  action_type: string;
  target_type?: string | null;
  target_id?: string | null;
  target_name?: string | null;
  ip_address?: string | null;
  details?: unknown;
  integrity_verified?: boolean | null;
  created_at: string;
};

const actionTypes = [
  "ROLE_CHANGE",
  "DELEGATED_PERMISSION_CHANGE",
  "ADMIN_RESET_PASSWORD",
  "USER_LIST",
  "AUDIT_LOG_VIEW",
  "STORAGE_GC",
  "SYSTEM_PURGE",
  "PII_PURGE",
  "STATS_EXPORT",
  "NEIS_EXPORT",
  "NEIS_SYNC",
];

const roleLabels: Record<string, string> = { admin: "관리자", teacher: "교사", student: "학생" };

const columns = ["시각", "활동", "사용자", "대상", "접속 IP", "기록 상태"];
const cellClass = "px-gutter-xs xl:px-gutter-sm py-gutter-sm whitespace-nowrap";
const filterClass =
  "w-full min-w-0 min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-label text-label-md text-on-surface focus:outline-hidden focus:ring-2 focus:ring-primary/40";

function actionTone(action: string): BadgeTone {
  if (action.includes("PURGE") || action.includes("DELETE") || action.includes("REVOKE")) {
    return "error";
  }
  if (action.includes("ROLE") || action.includes("PERMISSION") || action.includes("RESET")) {
    return "primary";
  }
  if (action.includes("EXPORT") || action.includes("NEIS") || action.includes("GC")) {
    return "info";
  }
  return "serenity";
}

/** 서버가 값을 주지 않은 기록을 정상이라고 보이지 않는다. */
function integrityBadge(entry: AuditEntry): { label: string; tone: BadgeTone } {
  if (entry.integrity_verified === true) return { label: "정상", tone: "success" };
  if (entry.integrity_verified === false) return { label: "변조 의심", tone: "error" };
  return { label: "확인 안 됨", tone: "pending" };
}

function roleLabel(entry: AuditEntry): string | null {
  return entry.actor_role ? (roleLabels[entry.actor_role.toLowerCase()] ?? null) : null;
}

function actorLabel(entry: AuditEntry): string {
  return entry.actor_name ?? entry.actor_id ?? "알 수 없음";
}

function formatKst(raw: string, withSeconds = false): string {
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: withSeconds ? "2-digit" : undefined,
    hourCycle: "h23",
  }).format(date);
}

function Field({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label
      className={cn(
        "flex flex-col gap-1 min-w-0 font-label text-label-sm text-on-surface-variant",
        className,
      )}
    >
      {label}
      {children}
    </label>
  );
}

function EntryDetail({ entry }: { entry: AuditEntry }) {
  const rows = [
    ["기록 번호", String(entry.log_id)],
    ["시각", formatKst(entry.created_at, true)],
    ["활동 코드", entry.action_type],
    ["사용자 아이디", entry.actor_id ?? "없음"],
    ["대상", [entry.target_type, entry.target_id].filter(Boolean).join(" ") || "없음"],
  ];
  const hasDetails =
    entry.details !== null &&
    entry.details !== undefined &&
    (typeof entry.details !== "object" || Object.keys(entry.details).length > 0);

  return (
    <div className="rounded-md bg-surface-container-low p-gutter-md flex flex-col gap-gutter-sm whitespace-normal">
      <dl className="grid grid-cols-[auto_1fr] gap-x-gutter-md gap-y-1 font-body text-body-sm">
        {rows.map(([label, value]) => (
          <Fragment key={label}>
            <dt className="text-on-surface-variant">{label}</dt>
            <dd className="min-w-0 break-all text-on-surface tabular-nums">{value}</dd>
          </Fragment>
        ))}
      </dl>
      {hasDetails ? (
        <pre className="font-mono text-mono-sm text-on-surface-variant whitespace-pre-wrap break-all max-h-60 overflow-y-auto">
          {JSON.stringify(entry.details, null, 2)}
        </pre>
      ) : (
        <p className="font-body text-body-sm text-on-surface-variant">추가로 남은 내용이 없습니다.</p>
      )}
    </div>
  );
}

const initialFilters = { actionType: "", actorRole: "", keyword: "", startDate: "", endDate: "" };

export function AuditLog() {
  const { open } = useDialog();
  const begin = useLatestRequest();

  const [filters, setFilters] = useState(initialFilters);
  const [keywordInput, setKeywordInput] = useState("");
  const [masked, setMasked] = useState(true);
  const [sortDirection, setSortDirection] = useState<"desc" | "asc">("desc");
  const [page, setPage] = useState(1);

  /** null이면 아직 받지 못한 상태 */
  const [entries, setEntries] = useState<AuditEntry[] | null>(null);
  const [meta, setMeta] = useState<PageMetadata | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isRangeReversed =
    filters.startDate !== "" && filters.endDate !== "" && filters.startDate > filters.endDate;
  const isFiltered = Object.values(filters).some(Boolean);
  const isLoading = entries === null && error === null && !isRangeReversed;

  const loadLogs = useCallback(async () => {
    const isCurrent = begin();
    // 가리기를 다시 켰을 때 가리지 않은 이전 내용이 화면에 남지 않도록 먼저 비운다.
    setEntries(null);
    setExpandedId(null);
    setError(null);
    if (isRangeReversed) return;
    try {
      const res = await adminApi.auditLogs({
        action_type: filters.actionType || undefined,
        actor_role: filters.actorRole || undefined,
        keyword: filters.keyword || undefined,
        start_date: filters.startDate || undefined,
        end_date: filters.endDate || undefined,
        sort_by: "created_at",
        sort_direction: sortDirection,
        masked,
        page,
        size: 20,
      });
      if (!isCurrent()) return;
      setEntries((res.data ?? []) as AuditEntry[]);
      setMeta((res.metadata as PageMetadata | null) ?? null);
    } catch (err) {
      if (!isCurrent()) return;
      setError(err instanceof ApiError ? err.message : "감사 로그를 불러오지 못했습니다.");
    }
  }, [begin, filters, isRangeReversed, masked, page, sortDirection]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadLogs(), 0);
    return () => window.clearTimeout(timer);
  }, [loadLogs]);

  function changeFilters(next: Partial<typeof initialFilters>) {
    setFilters((prev) => ({ ...prev, ...next }));
    setPage(1);
  }

  function toggleEntry(id: number) {
    setExpandedId((prev) => (prev === id ? null : id));
  }

  const emptyMessage = isFiltered
    ? "조건에 맞는 기록이 없습니다. 조건을 바꿔 보세요."
    : "아직 남은 기록이 없습니다.";

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <PageTitle>감사 로그</PageTitle>
        <div className="flex items-center gap-gutter-sm min-h-10">
          <span id="audit-mask-label" className="font-label text-label-md text-on-surface">
            개인정보 가리기 {masked ? "켜짐" : "꺼짐"}
          </span>
          <Switch
            aria-labelledby="audit-mask-label"
            checked={masked}
            onCheckedChange={(checked) => {
              begin(); // 아직 오는 중인 응답은 버린다
              setEntries(null);
              setExpandedId(null);
              setMasked(checked);
              setPage(1);
            }}
          />
        </div>
      </div>

      <div className="flex max-lg:flex-col items-stretch lg:items-start gap-gutter-md">
        <div className="flex-1 min-w-0 flex flex-col gap-gutter-sm">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              changeFilters({ keyword: keywordInput.trim() });
            }}
            className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 items-end gap-gutter-sm"
          >
            <Field label="활동">
              <select
                className={filterClass}
                value={filters.actionType}
                onChange={(event) => changeFilters({ actionType: event.target.value })}
              >
                <option value="">전체</option>
                {actionTypes.map((type) => (
                  <option key={type} value={type}>
                    {auditActionLabel(type)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="역할">
              <select
                className={filterClass}
                value={filters.actorRole}
                onChange={(event) => changeFilters({ actorRole: event.target.value })}
              >
                <option value="">전체</option>
                {Object.entries(roleLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="시작일">
              <input
                type="date"
                value={filters.startDate}
                max={filters.endDate || undefined}
                onChange={(event) => changeFilters({ startDate: event.target.value })}
                className={filterClass}
              />
            </Field>
            <Field label="종료일">
              <input
                type="date"
                value={filters.endDate}
                min={filters.startDate || undefined}
                onChange={(event) => changeFilters({ endDate: event.target.value })}
                className={filterClass}
              />
            </Field>
            <Field label="정렬">
              <select
                className={filterClass}
                value={sortDirection}
                onChange={(event) => {
                  setSortDirection(event.target.value === "asc" ? "asc" : "desc");
                  setPage(1);
                }}
              >
                <option value="desc">최신순</option>
                <option value="asc">오래된순</option>
              </select>
            </Field>
            <div className="col-span-full flex items-end gap-gutter-xs">
              <Field label="사용자" className="flex-1 sm:max-w-[320px]">
                <input
                  type="search"
                  value={keywordInput}
                  onChange={(event) => setKeywordInput(event.target.value)}
                  placeholder="이름 또는 아이디"
                  className={cn(filterClass, "font-body font-normal")}
                />
              </Field>
              <Button type="submit" variant="secondary" size="compact">
                검색
              </Button>
              {isFiltered ? (
                <Button
                  variant="text"
                  size="compact"
                  onClick={() => {
                    setKeywordInput("");
                    changeFilters(initialFilters);
                  }}
                >
                  조건 지우기
                </Button>
              ) : null}
            </div>
          </form>

          {isRangeReversed ? (
            <ErrorNotice>시작일이 종료일보다 늦습니다. 날짜를 다시 골라 주세요.</ErrorNotice>
          ) : error ? (
            <ErrorNotice onRetry={() => void loadLogs()}>{error}</ErrorNotice>
          ) : (
            <>
              <div className="flex flex-col gap-gutter-sm lg:hidden">
                {entries === null ? (
                  <EmptyCard>감사 로그를 불러오는 중입니다...</EmptyCard>
                ) : entries.length === 0 ? (
                  <EmptyCard>{emptyMessage}</EmptyCard>
                ) : (
                  entries.map((entry) => {
                    const integrity = integrityBadge(entry);
                    const role = roleLabel(entry);
                    const isExpanded = entry.log_id === expandedId;
                    return (
                      <Fragment key={entry.log_id}>
                        <ListCard
                          dense
                          selected={isExpanded}
                          onSelect={() => toggleEntry(entry.log_id)}
                          title={auditActionLabel(entry.action_type)}
                          caption={
                            <span className="flex flex-col tabular-nums whitespace-normal">
                              <span>
                                {actorLabel(entry)}
                                {role ? ` (${role})` : ""}
                                {entry.target_name ? ` → ${entry.target_name}` : ""}
                              </span>
                              <span>
                                {formatKst(entry.created_at)}
                                {entry.ip_address ? ` · ${entry.ip_address}` : ""}
                              </span>
                            </span>
                          }
                          trailing={
                            <Badge tone={integrity.tone} size="sm">
                              {integrity.label}
                            </Badge>
                          }
                        />
                        {isExpanded ? <EntryDetail entry={entry} /> : null}
                      </Fragment>
                    );
                  })
                )}
              </div>

              <div className="max-lg:hidden bg-surface-container-lowest rounded-lg overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                    <tr>
                      {columns.map((column) => (
                        <th
                          key={column}
                          scope="col"
                          className={cn(
                            cellClass,
                            "font-label text-label-md text-on-surface-variant",
                          )}
                        >
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/30 font-body text-body-md text-on-surface-variant tabular-nums">
                    {entries === null ? (
                      <EmptyRow colSpan={columns.length}>감사 로그를 불러오는 중입니다...</EmptyRow>
                    ) : entries.length === 0 ? (
                      <EmptyRow colSpan={columns.length}>{emptyMessage}</EmptyRow>
                    ) : (
                      entries.map((entry) => {
                        const integrity = integrityBadge(entry);
                        const role = roleLabel(entry);
                        const isExpanded = entry.log_id === expandedId;
                        return (
                          <Fragment key={entry.log_id}>
                            <SelectableRow
                              selected={isExpanded}
                              onSelect={() => toggleEntry(entry.log_id)}
                            >
                              <td className={cn(cellClass, "text-body-sm")}>
                                {formatKst(entry.created_at)}
                              </td>
                              <td className={cellClass}>
                                <Badge tone={actionTone(entry.action_type)}>
                                  {auditActionLabel(entry.action_type)}
                                </Badge>
                              </td>
                              <td
                                className={cn(
                                  cellClass,
                                  "font-title text-title-md text-on-surface",
                                )}
                              >
                                {actorLabel(entry)}
                                {role ? (
                                  <span className="ml-1 font-label text-label-sm text-on-surface-variant">
                                    {role}
                                  </span>
                                ) : null}
                              </td>
                              <td className={cellClass}>{entry.target_name ?? "—"}</td>
                              <td className={cn(cellClass, "text-body-sm")}>
                                {entry.ip_address ?? "—"}
                              </td>
                              <td className={cellClass}>
                                <Badge tone={integrity.tone} size="sm">
                                  {integrity.label}
                                </Badge>
                              </td>
                            </SelectableRow>
                            {isExpanded ? (
                              <tr>
                                <td colSpan={columns.length} className="p-gutter-sm">
                                  <EntryDetail entry={entry} />
                                </td>
                              </tr>
                            ) : null}
                          </Fragment>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {meta && meta.total_pages > 1 ? (
                <div className="flex items-center justify-end gap-gutter-sm tabular-nums">
                  <Button
                    variant="secondary"
                    size="compact"
                    disabled={isLoading || page <= 1}
                    onClick={() => setPage((prev) => prev - 1)}
                  >
                    이전
                  </Button>
                  <span className="font-label text-label-md text-on-surface-variant">
                    {page} / {meta.total_pages} (총 {meta.total_elements}건)
                  </span>
                  <Button
                    variant="secondary"
                    size="compact"
                    disabled={isLoading || page >= meta.total_pages}
                    onClick={() => setPage((prev) => prev + 1)}
                  >
                    다음
                  </Button>
                </div>
              ) : null}
            </>
          )}
        </div>

        <aside
          aria-label="저장 공간 정리"
          className="lg:w-[240px] xl:w-[300px] shrink-0 bg-surface-container-lowest rounded-md lg:rounded-lg max-lg:border border-outline-variant/60 p-gutter-md xl:p-gutter-lg flex flex-col gap-gutter-lg"
        >
          <h2 className="font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface">
            저장 공간 정리
          </h2>
          <div className="flex flex-col gap-gutter-sm">
            <p className="font-body text-body-sm text-on-surface-variant">
              어디에도 쓰이지 않는 첨부파일을 찾아 지웁니다. 지우기 전에 개수를
              보여 드립니다.
            </p>
            <Button
              variant="secondary"
              size="md"
              onClick={() =>
                open("orphan-cleanup", { data: { onSaved: () => void loadLogs() } })
              }
              className="w-full gap-gutter-xs whitespace-normal!"
            >
              <Icon name="cleaning_services" className="text-[18px]" />
              연결이 끊긴 첨부파일 정리
            </Button>
          </div>
          <div className="flex flex-col gap-gutter-sm">
            <p className="font-body text-body-sm text-on-surface-variant">
              보관 기간이 지난 학생 정보와 삭제된 자료를 완전히 지웁니다. 되돌릴 수 없습니다.
            </p>
            <Button
              variant="dangerText"
              size="compact"
              onClick={() =>
                open("permanent-delete", {
                  data: { mode: "system-purge", onSaved: () => void loadLogs() },
                })
              }
              className="w-full gap-gutter-xs whitespace-normal!"
            >
              <Icon name="delete_forever" className="text-[18px]" />
              보관 만료 데이터 영구 삭제
            </Button>
          </div>
        </aside>
      </div>
    </>
  );
}

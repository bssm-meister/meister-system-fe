"use client";

import { useCallback, useEffect, useState } from "react";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageTitle } from "@/components/shell/page-layout";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { EmptyCard, ListCard } from "@/components/ui/list-card";
import { EmptyRow } from "@/components/ui/table-rows";
import {
  adminApi,
  ApiError,
  apiGetEnvelope,
  type PageMetadata,
} from "@/lib/api";
import { cn } from "@/lib/cn";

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
  integrity_verified?: boolean;
  created_at: string;
};

type StorageGcPreview = {
  scanned?: number;
  orphans_found?: number;
  bytes_freed?: number;
};

const actionTypes = [
  "",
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

const columns = ["시각", "행위 구분", "사용자", "대상", "IP", "무결성"];
const cellClass = "px-gutter-xs xl:px-gutter-sm py-gutter-sm whitespace-nowrap";
const filterClass =
  "min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-label text-label-md text-on-surface focus:outline-hidden focus:ring-2 focus:ring-primary/40";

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

function formatKst(raw: string): string {
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return raw;
  return dt.toLocaleString("ko-KR", { timeZone: "Asia/Seoul", hour12: false });
}

function formatBytes(bytes: number | undefined): string {
  const v = Number(bytes ?? 0);
  if (v <= 0) return "0 B";
  if (v < 1024) return `${v} B`;
  if (v < 1024 * 1024) return `${(v / 1024).toFixed(1)} KB`;
  if (v < 1024 * 1024 * 1024) return `${(v / (1024 * 1024)).toFixed(1)} MB`;
  return `${(v / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function AuditLog() {
  const { open } = useDialog();

  const [actionType, setActionType] = useState("");
  const [actorRole, setActorRole] = useState("");
  const [keywordInput, setKeywordInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [masked, setMasked] = useState(true);
  const [sortDirection, setSortDirection] = useState<"desc" | "asc">("desc");
  const [page, setPage] = useState(1);

  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [meta, setMeta] = useState<PageMetadata | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [gcPreview, setGcPreview] = useState<StorageGcPreview | null>(null);

  const loadLogs = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      // 실제 BE 계약(GET /admin/audit-logs)
      const res = await apiGetEnvelope<AuditEntry[]>("/admin/audit-logs", {
        action_type: actionType || undefined,
        actor_role: actorRole || undefined,
        keyword: keyword || undefined,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
        sort_by: "created_at",
        sort_direction: sortDirection,
        masked,
        page,
        size: 20,
      });
      setEntries(Array.isArray(res.data) ? res.data : []);
      setMeta((res.metadata as PageMetadata | null) ?? null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "감사 로그를 불러오지 못했습니다.");
    } finally {
      setIsLoading(false);
    }
  }, [actionType, actorRole, endDate, keyword, masked, page, sortDirection, startDate]);

  const loadGcPreview = useCallback(async () => {
    try {
      const res = (await adminApi.storageGc({
        max_age_seconds: 3600,
        dry_run: true,
      })) as StorageGcPreview;
      setGcPreview(res);
    } catch {
      setGcPreview(null);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadLogs();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadLogs]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadGcPreview();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadGcPreview]);

  return (
    <>
      <div className="flex flex-col gap-gutter-sm">
        <Breadcrumb items={["관리자", "감사 로그"]} />
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <PageTitle>감사 로그</PageTitle>
          <label className="inline-flex items-center gap-gutter-xs font-label text-label-md text-on-surface cursor-pointer">
            <input
              type="checkbox"
              checked={masked}
              onChange={(e) => {
                setMasked(e.target.checked);
                setPage(1);
              }}
              className="rounded border-outline-variant text-primary focus:ring-primary"
            />
            개인정보 마스킹
          </label>
        </div>
      </div>

      <div className="flex max-lg:flex-col items-stretch lg:items-start gap-gutter-md">
        <div className="flex-1 min-w-0 flex flex-col gap-gutter-sm">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setKeyword(keywordInput.trim());
            }}
            className="flex flex-wrap items-center gap-gutter-xs"
          >
            <select
              aria-label="행위 구분 필터"
              className={filterClass}
              value={actionType}
              onChange={(e) => {
                setActionType(e.target.value);
                setPage(1);
              }}
            >
              <option value="">행위 전체</option>
              {actionTypes
                .filter(Boolean)
                .map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
            </select>
            <select
              aria-label="역할 필터"
              className={filterClass}
              value={actorRole}
              onChange={(e) => {
                setActorRole(e.target.value);
                setPage(1);
              }}
            >
              <option value="">역할 전체</option>
              <option value="admin">관리자</option>
              <option value="teacher">교사</option>
              <option value="student">학생</option>
            </select>
            <input
              type="date"
              aria-label="시작일"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className={filterClass}
            />
            <input
              type="date"
              aria-label="종료일"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className={filterClass}
            />
            <input
              type="search"
              aria-label="행위자 검색"
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              placeholder="행위자 ID/이름"
              className={cn(filterClass, "font-body font-normal")}
            />
            <Button type="submit" variant="secondary" size="compact">
              검색
            </Button>
            <Button
              type="button"
              variant="text"
              size="compact"
              onClick={() => {
                setSortDirection((prev) => (prev === "desc" ? "asc" : "desc"));
                setPage(1);
              }}
            >
              {sortDirection === "desc" ? "최신순" : "오래된순"}
            </Button>
          </form>

          {error ? (
            <div
              role="alert"
              className="rounded-md bg-error-container px-gutter-md py-gutter-sm text-error font-body text-body-sm"
            >
              {error}
            </div>
          ) : null}

          <div className="flex flex-col gap-gutter-sm lg:hidden">
            {isLoading ? (
              <EmptyCard>감사 로그를 불러오는 중...</EmptyCard>
            ) : entries.length === 0 ? (
              <EmptyCard>조건에 맞는 로그가 없습니다.</EmptyCard>
            ) : (
              entries.map((entry) => (
                <ListCard
                  key={entry.log_id}
                  dense
                  title={`${entry.actor_name ?? entry.actor_id ?? "시스템"} · ${entry.target_name ?? entry.target_type ?? "—"}`}
                  caption={
                    <span className="tabular-nums whitespace-normal">
                      {formatKst(entry.created_at)} · {entry.ip_address ?? "—"}
                    </span>
                  }
                  trailing={
                    <Badge tone={actionTone(entry.action_type)} size="sm">
                      {entry.action_type}
                    </Badge>
                  }
                />
              ))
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
                      className={cn(cellClass, "font-label text-label-md text-on-surface-variant")}
                    >
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30 font-body text-body-md text-on-surface-variant tabular-nums">
                {isLoading ? (
                  <EmptyRow colSpan={columns.length}>감사 로그를 불러오는 중...</EmptyRow>
                ) : entries.length === 0 ? (
                  <EmptyRow colSpan={columns.length}>조건에 맞는 로그가 없습니다.</EmptyRow>
                ) : (
                  entries.map((entry) => (
                    <tr
                      key={entry.log_id}
                      onClick={() =>
                        setExpandedId((prev) => (prev === entry.log_id ? null : entry.log_id))
                      }
                      className="hover:bg-surface-container-low/40 transition-colors cursor-pointer"
                    >
                      <td className={cn(cellClass, "text-body-sm")}>
                        {formatKst(entry.created_at)}
                      </td>
                      <td className={cellClass}>
                        <Badge
                          tone={actionTone(entry.action_type)}
                          className="px-1.5! py-0.5! font-mono!"
                        >
                          {entry.action_type}
                        </Badge>
                      </td>
                      <td className={cn(cellClass, "font-title text-title-md text-on-surface")}>
                        {entry.actor_name ?? entry.actor_id ?? "—"}
                        {entry.actor_role ? (
                          <span className="ml-1 font-label text-label-sm text-on-surface-variant">
                            ({entry.actor_role})
                          </span>
                        ) : null}
                      </td>
                      <td className={cellClass}>
                        {entry.target_name ?? entry.target_type ?? "—"}
                      </td>
                      <td className={cn(cellClass, "font-mono text-label-md")}>
                        {entry.ip_address ?? "—"}
                      </td>
                      <td className={cellClass}>
                        <Badge
                          tone={entry.integrity_verified === false ? "error" : "success"}
                          size="sm"
                        >
                          {entry.integrity_verified === false ? "검증 실패" : "검증됨"}
                        </Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {expandedId !== null ? (
            <div className="rounded-md bg-surface-container-low p-gutter-md flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-on-surface">
                  로그 #{expandedId} 상세 정보
                </span>
                <button
                  type="button"
                  onClick={() => setExpandedId(null)}
                  className="font-label text-label-md text-primary hover:underline"
                >
                  닫기
                </button>
              </div>
              <pre className="font-mono text-mono-sm text-on-surface-variant overflow-x-auto max-h-48">
                {JSON.stringify(
                  entries.find((e) => e.log_id === expandedId)?.details ?? {},
                  null,
                  2,
                )}
              </pre>
            </div>
          ) : null}

          {meta && meta.total_pages > 1 ? (
            <div className="flex items-center justify-end gap-gutter-sm tabular-nums">
              <Button
                variant="secondary"
                size="sm"
                disabled={!meta.has_prev && page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                이전
              </Button>
              <span className="font-label text-label-md text-on-surface-variant">
                {page} / {meta.total_pages} (총 {meta.total_elements}건)
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={!meta.has_next && page >= meta.total_pages}
                onClick={() => setPage((p) => p + 1)}
              >
                다음
              </Button>
            </div>
          ) : null}
        </div>

        <aside
          aria-label="스토리지 현황"
          className="lg:w-[240px] xl:w-[300px] shrink-0 bg-surface-container-lowest rounded-md lg:rounded-lg max-lg:border border-outline-variant/60 p-gutter-md xl:p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface">
              스토리지 · 정리
            </h2>
            <div className="w-8 h-8 rounded-md bg-serenity-soft text-on-serenity-soft flex items-center justify-center shrink-0">
              <Icon name="storage" className="text-[18px]" />
            </div>
          </div>
          <div className="bg-surface-container-low rounded-md p-gutter-md flex flex-col gap-gutter-xs tabular-nums">
            <span className="font-label text-label-md text-on-surface-variant">
              고아 파일 시뮬레이션 (1시간 유예)
            </span>
            <span className="font-title text-title-md text-on-surface">
              검사 {gcPreview?.scanned ?? "—"}개 · 고아 {gcPreview?.orphans_found ?? "—"}개
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">
              회수 가능: {gcPreview ? formatBytes(gcPreview.bytes_freed) : "—"}
            </span>
          </div>
          <Button
            variant="primary"
            size="md"
            onClick={() =>
              open("orphan-cleanup", {
                data: {
                  onSaved: () => {
                    void loadGcPreview();
                    void loadLogs();
                  },
                },
              })
            }
            className="w-full gap-gutter-xs"
          >
            <Icon name="cleaning_services" className="text-[18px]" />
            고아 파일 정리
          </Button>
          <Button
            variant="dangerText"
            size="compact"
            onClick={() =>
              open("permanent-delete", {
                data: {
                  mode: "system-purge",
                  onSaved: () => void loadLogs(),
                },
              })
            }
            className="w-full gap-gutter-xs"
          >
            <Icon name="delete_forever" className="text-[18px]" />
            만료 데이터 영구 정리
          </Button>
        </aside>
      </div>
    </>
  );
}

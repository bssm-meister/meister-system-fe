"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { EmptyCard, ListCard } from "@/components/ui/list-card";
import { EmptyRow } from "@/components/ui/table-rows";
import { ApiError, pointsApi, useAcademicYear } from "@/lib/api";
import type { PointType, RuleView } from "@/lib/api/endpoints/points";

function formatSignedPoints(points: number): string {
  if (points > 0) return `+${points}`;
  if (points < 0) return `−${Math.abs(points)}`;
  return "0";
}

export function RulesSection() {
  const { year } = useAcademicYear();
  const { open } = useDialog();

  const [rules, setRules] = useState<RuleView[]>([]);
  const [typeFilter, setTypeFilter] = useState<"" | PointType>("");
  const [includeInactive, setIncludeInactive] = useState(true);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadRules = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await pointsApi.listRules({
        year,
        type: typeFilter || undefined,
        include_inactive: includeInactive,
      });
      setRules(Array.isArray(res) ? res : []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "생활규정 목록을 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }, [year, typeFilter, includeInactive]);

  useEffect(() => {
    queueMicrotask(() => {
      void loadRules();
    });
  }, [loadRules]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rules;
    return rules.filter((r) =>
      `${r.code} ${r.name} ${r.related_area ?? ""} ${r.description ?? ""}`.toLowerCase().includes(q),
    );
  }, [rules, query]);

  function openCreate() {
    open("rule-edit", {
      data: {
        rule: null,
        onSaved: () => void loadRules(),
      },
    });
  }

  function openEdit(rule: RuleView) {
    open("rule-edit", {
      data: {
        rule,
        onSaved: () => void loadRules(),
        onDeleted: () => void loadRules(),
      },
    });
  }

  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <select
            aria-label="상벌점 구분 필터"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as "" | PointType)}
            className="min-h-9 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface"
          >
            <option value="">전체 구분</option>
            <option value="MERIT">상점</option>
            <option value="DEMERIT">벌점</option>
          </select>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="코드·항목명·분류 검색"
            aria-label="생활규정 검색"
            className="min-h-9 w-56 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface"
          />
          <label className="inline-flex items-center gap-1.5 font-label text-label-md text-on-surface-variant cursor-pointer">
            <input
              type="checkbox"
              checked={includeInactive}
              onChange={(e) => setIncludeInactive(e.target.checked)}
              className="rounded border-outline-variant text-primary focus:ring-primary"
            />
            비활성 포함
          </label>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <span className="font-label text-label-md text-on-surface-variant tabular-nums">
            총 {filtered.length}건
          </span>
          <Button variant="primary" size="compact" onClick={openCreate} className="gap-gutter-xs">
            <Icon name="add" className="text-[18px]" />
            규정 등록
          </Button>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-md bg-error-container px-gutter-md py-gutter-sm text-error font-body text-body-sm"
        >
          {error}
        </div>
      ) : null}

      <div className="flex flex-col gap-gutter-sm lg:hidden">
        {loading ? (
          <EmptyCard>생활규정 목록을 불러오는 중...</EmptyCard>
        ) : filtered.length === 0 ? (
          <EmptyCard>등록된 생활규정 항목이 없습니다.</EmptyCard>
        ) : (
          filtered.map((rule) => (
            <ListCard
              key={rule.id}
              dense
              title={
                <span className="inline-flex items-center gap-gutter-xs">
                  <code className="font-mono text-label-md text-on-surface-variant">
                    {rule.code}
                  </code>
                  <span>{rule.name}</span>
                </span>
              }
              caption={`${rule.related_area || "미분류"} · ${formatSignedPoints(rule.points)}점${rule.is_active === false ? " · 비활성" : ""}`}
              trailing={
                <Badge tone={rule.type === "MERIT" ? "success" : "error"} size="sm">
                  {rule.type === "MERIT" ? "상점" : "벌점"}
                </Badge>
              }
              onSelect={() => openEdit(rule)}
            />
          ))
        )}
      </div>

      <div className="overflow-x-auto max-lg:hidden rounded-lg border border-outline-variant/40 bg-surface-container-lowest">
        <table className="w-full border-collapse text-left">
          <thead className="bg-surface-container-low/60 border-b border-outline-variant/40">
            <tr>
              <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant whitespace-nowrap">
                코드
              </th>
              <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant whitespace-nowrap">
                구분
              </th>
              <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant whitespace-nowrap">
                분류(영역)
              </th>
              <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant">
                항목명 / 설명
              </th>
              <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant text-right whitespace-nowrap">
                배점
              </th>
              <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant text-center whitespace-nowrap">
                상태
              </th>
              <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant text-right whitespace-nowrap">
                관리
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/30 font-body text-body-sm">
            {loading ? (
              <EmptyRow colSpan={7}>생활규정 목록을 불러오는 중...</EmptyRow>
            ) : filtered.length === 0 ? (
              <EmptyRow colSpan={7}>
                등록된 생활규정 항목이 없습니다. 우측 상단 &lsquo;규정 등록&rsquo;으로 추가하세요.
              </EmptyRow>
            ) : (
              filtered.map((rule) => (
                <tr
                  key={rule.id}
                  onClick={() => openEdit(rule)}
                  className="hover:bg-surface-container-low/50 cursor-pointer transition-colors"
                >
                  <td className="px-gutter-md py-gutter-sm font-mono text-label-md text-on-surface whitespace-nowrap">
                    {rule.code}
                  </td>
                  <td className="px-gutter-md py-gutter-sm whitespace-nowrap">
                    <Badge tone={rule.type === "MERIT" ? "success" : "error"} size="sm">
                      {rule.type === "MERIT" ? "상점" : "벌점"}
                    </Badge>
                  </td>
                  <td className="px-gutter-md py-gutter-sm text-on-surface-variant whitespace-nowrap">
                    {rule.related_area || "—"}
                  </td>
                  <td className="px-gutter-md py-gutter-sm">
                    <div className="font-title text-title-sm text-on-surface">{rule.name}</div>
                    {rule.description ? (
                      <div className="text-body-sm text-on-surface-variant truncate max-w-[360px]">
                        {rule.description}
                      </div>
                    ) : null}
                  </td>
                  <td
                    className={`px-gutter-md py-gutter-sm text-right font-title text-title-sm tabular-nums whitespace-nowrap ${
                      rule.type === "MERIT" ? "text-success" : "text-error"
                    }`}
                  >
                    {formatSignedPoints(rule.points)}점
                  </td>
                  <td className="px-gutter-md py-gutter-sm text-center whitespace-nowrap">
                    <Badge tone={rule.is_active === false ? "neutral" : "success"} size="sm">
                      {rule.is_active === false ? "비활성" : "사용 중"}
                    </Badge>
                  </td>
                  <td className="px-gutter-md py-gutter-sm text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEdit(rule);
                      }}
                      className="font-label text-label-md text-primary hover:underline"
                    >
                      수정
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

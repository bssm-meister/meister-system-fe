"use client";

import { useCallback, useEffect, useState } from "react";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { EmptyCard } from "@/components/ui/list-card";
import { ApiError, pointsApi, useAcademicYear } from "@/lib/api";
import type { PointType, RuleView } from "@/lib/api/endpoints/points";
import { cn } from "@/lib/cn";
import { useLatestRequest } from "@/lib/hooks/use-latest-request";

const fieldClass =
  "min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface";

type Loaded = { year: number; rules: RuleView[]; error: string | null };

function signedPoints(rule: RuleView): string {
  return `${rule.type === "MERIT" ? "+" : "−"}${Math.abs(rule.points)}점`;
}

/** 상벌점을 줄 때 고르는 생활규정 목록 */
export function RuleList() {
  const { year } = useAcademicYear();
  const { open } = useDialog();
  const begin = useLatestRequest();
  const [result, setResult] = useState<Loaded | null>(null);
  const [typeFilter, setTypeFilter] = useState<"" | PointType>("");
  const [includeInactive, setIncludeInactive] = useState(true);
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    const isCurrent = begin();
    try {
      const rows = await pointsApi.listRules({ year, include_inactive: true });
      if (isCurrent()) setResult({ year, rules: Array.isArray(rows) ? rows : [], error: null });
    } catch (err) {
      if (!isCurrent()) return;
      const error = err instanceof ApiError ? err.message : "생활규정을 불러오지 못했습니다.";
      setResult({ year, rules: [], error });
    }
  }, [begin, year]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const loaded = result?.year === year ? result : null;
  const keyword = query.trim().toLowerCase();
  const visibleRules = (loaded?.rules ?? []).filter(
    (rule) =>
      (!typeFilter || rule.type === typeFilter) &&
      (includeInactive || rule.is_active !== false) &&
      (!keyword ||
        [rule.code, rule.name, rule.related_area, rule.description]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(keyword)),
  );

  function retry() {
    setResult(null);
    void load();
  }

  function editRule(rule?: RuleView) {
    open("rule-edit", { data: { rule, onSaved: load } });
  }

  function deleteRule(rule: RuleView) {
    open("delete-confirm", {
      data: {
        title: "이 생활규정을 삭제할까요?",
        target: rule.name,
        description: `${year}학년도 생활규정 「${rule.name}」(${rule.code}, ${signedPoints(rule)})을 삭제합니다. 삭제한 뒤에는 상벌점을 줄 때 고를 수 없습니다.`,
      },
      onSubmit: async () => {
        await pointsApi.deleteRule(rule.id);
        await load();
      },
    });
  }

  if (loaded?.error) {
    return (
      <div
        role="alert"
        className="rounded-md bg-error-container px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm text-error font-body text-body-sm"
      >
        <span>{loaded.error}</span>
        <Button variant="secondary" size="compact" onClick={retry} className="shrink-0">
          다시 시도
        </Button>
      </div>
    );
  }

  return (
    <Card aria-label="생활규정" className="gap-gutter-md">
      <CardHeader title={`${year}학년도 생활규정`}>
        <div className="flex flex-wrap items-center gap-gutter-xs">
          <Button
            variant="secondary"
            size="compact"
            label="md"
            onClick={() => open("ai-merit-rules-pdf", { data: { year, onSaved: load } })}
            className="gap-gutter-xs"
          >
            <Icon name="auto_awesome" className="text-[16px]" />
            PDF로 AI 규정 생성
          </Button>
          <Button
            variant="primary"
            size="compact"
            label="md"
            onClick={() => editRule()}
            className="gap-gutter-xs"
          >
            <Icon name="add" className="text-[16px]" />
            규정 추가
          </Button>
        </div>
      </CardHeader>
      <div className="flex flex-wrap items-center gap-gutter-sm">
        <select
          aria-label="상점·벌점"
          value={typeFilter}
          onChange={(event) => setTypeFilter(event.target.value as "" | PointType)}
          className={fieldClass}
        >
          <option value="">상점·벌점 모두</option>
          <option value="MERIT">상점</option>
          <option value="DEMERIT">벌점</option>
        </select>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="코드·이름·분류 검색"
          aria-label="생활규정 검색"
          className={cn(fieldClass, "flex-1 min-w-0 lg:flex-none lg:w-56")}
        />
        <label className="inline-flex items-center gap-gutter-xs min-h-10 font-label text-label-md text-on-surface-variant cursor-pointer">
          <input
            type="checkbox"
            checked={includeInactive}
            onChange={(event) => setIncludeInactive(event.target.checked)}
            className="rounded-xs border-outline-variant text-primary focus:ring-primary"
          />
          사용 안 하는 규정 포함
        </label>
      </div>
      {!loaded ? (
        <EmptyCard>생활규정을 불러오는 중...</EmptyCard>
      ) : loaded.rules.length === 0 ? (
        <EmptyCard>
          {year}학년도에 등록된 생활규정이 없습니다. 규정을 추가하면 상벌점을 줄 때 고를 수
          있습니다.
        </EmptyCard>
      ) : visibleRules.length === 0 ? (
        <EmptyCard>조건에 맞는 생활규정이 없습니다. 검색어나 필터를 바꿔 보세요.</EmptyCard>
      ) : (
        (["MERIT", "DEMERIT"] as const).map((type) => {
          const rules = visibleRules.filter((rule) => rule.type === type);
          if (rules.length === 0) return null;
          return (
            <section key={type} className="flex flex-col gap-gutter-xs">
              <h3 className="font-label text-label-lg text-on-surface-variant">
                {type === "MERIT" ? "상점" : "벌점"} {rules.length}건
              </h3>
              <ul className="divide-y divide-outline-variant/30 border-y border-outline-variant/30">
                {rules.map((rule) => (
                  <li
                    key={rule.id}
                    className="py-gutter-sm flex flex-wrap items-center gap-x-gutter-md gap-y-gutter-xs"
                  >
                    <div className="flex-1 min-w-[180px] flex flex-col gap-0.5">
                      <span
                        className={cn(
                          "font-title text-title-md",
                          rule.is_active === false ? "text-on-surface-variant" : "text-on-surface",
                        )}
                      >
                        {rule.name}
                      </span>
                      <span className="font-body text-body-sm text-on-surface-variant">
                        {[rule.code, rule.related_area, rule.description].filter(Boolean).join(" · ")}
                      </span>
                    </div>
                    {rule.is_active === false ? <Badge tone="neutral">사용 안 함</Badge> : null}
                    <span
                      className={cn(
                        "font-title text-title-md tabular-nums",
                        type === "MERIT" ? "text-primary" : "text-error",
                      )}
                    >
                      {signedPoints(rule)}
                    </span>
                    <div className="flex items-center">
                      <Button
                        variant="text"
                        size="compact"
                        label="md"
                        aria-label={`수정, ${rule.name}`}
                        onClick={() => editRule(rule)}
                      >
                        수정
                      </Button>
                      <Button
                        variant="dangerText"
                        size="compact"
                        label="md"
                        aria-label={`삭제, ${rule.name}`}
                        onClick={() => deleteRule(rule)}
                      >
                        삭제
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}
    </Card>
  );
}

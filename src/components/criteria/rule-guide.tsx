"use client";

import { useState } from "react";
import { Card, CardHeader } from "@/components/ui/card";
import { ErrorNotice } from "@/components/ui/error-notice";
import { EmptyCard } from "@/components/ui/list-card";
import { pointsApi } from "@/lib/api";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";
import { netDemeritAlertLevels } from "@/lib/points";
import { RuleGroups } from "./rule-groups";

/** 상점과 벌점을 받는 항목을 찾아보는 화면 */
export function RuleGuide({ year }: { year: number }) {
  const { data, error, isLoading, reload } = useKeyedLoad(String(year), () =>
    pointsApi.listRules({ year, is_active: true }),
  );
  const [query, setQuery] = useState("");

  if (isLoading) return <EmptyCard>생활규정을 불러오는 중입니다...</EmptyCard>;
  if (!data) return <ErrorNotice onRetry={reload}>{error}</ErrorNotice>;
  if (data.length === 0) {
    return <EmptyCard>{year}학년도에 등록된 생활규정이 없습니다.</EmptyCard>;
  }

  const keyword = query.trim().toLowerCase();
  const visible = data.filter((rule) =>
    [rule.name, rule.description].some((text) => text?.toLowerCase().includes(keyword)),
  );

  return (
    <Card aria-label="생활규정" className="gap-gutter-md">
      <CardHeader title={`${year}학년도 생활규정`}>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="예: 지각, 봉사"
          aria-label="생활규정 검색"
          className="min-h-11 w-full lg:w-64 px-gutter-md rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </CardHeader>
      <p className="font-body text-body-lg text-on-surface-variant text-pretty break-keep tabular-nums">
        벌점에서 상점을 뺀 순벌점이 {netDemeritAlertLevels.join("점과 ")}점이 되면 담임·부담임
        선생님께 알림이 갑니다.
      </p>
      {visible.length > 0 ? (
        <RuleGroups rules={visible} className="lg:grid-cols-2" />
      ) : (
        <p role="status" className="font-body text-body-lg text-on-surface">
          ‘{query.trim()}’에 맞는 생활규정이 없습니다.
        </p>
      )}
    </Card>
  );
}

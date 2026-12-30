"use client";

import { useState } from "react";
import { PageMain, PageTitle, SidePanel, SplitPage } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyCard, ListCard } from "@/components/ui/list-card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { StatTile } from "@/components/ui/stat-card";
import { EmptyRow } from "@/components/ui/table-rows";
import { fetchAllPages, pointsApi, useAcademicYear } from "@/lib/api";
import type { PointType, PointView } from "@/lib/api/endpoints/points";
import { cn } from "@/lib/cn";
import { useDataChanged } from "@/lib/data-events";
import { formatKstDate } from "@/lib/certification";
import { ErrorNotice } from "@/components/ui/error-notice";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";

const columns: Array<{ caption: string; className?: string }> = [
  { caption: "발생일" },
  { caption: "구분" },
  { caption: "항목·사유", className: "w-full" },
  { caption: "점수", className: "text-right" },
  { caption: "부여한 선생님" },
];

/** 순벌점이 이 점수가 되면 담임·부담임 선생님께 알림이 간다. */
const alertLevels = [10, 20];

function signedPoints(type: PointType, points: number): string {
  if (points === 0) return "0점";
  return `${type === "MERIT" ? "+" : "−"}${Math.abs(points)}점`;
}

function sumPoints(items: PointView[], type: PointType): number {
  return items
    .filter((item) => item.type === type)
    .reduce((sum, item) => sum + Math.abs(item.points), 0);
}

function TypeBadge({ type }: { type: PointType }) {
  return (
    <Badge tone={type === "MERIT" ? "primary" : "error"}>
      {type === "MERIT" ? "상점" : "벌점"}
    </Badge>
  );
}

export function StudentPointsView() {
  const { year } = useAcademicYear();
  const points = useKeyedLoad(String(year), async () => {
    const result = await fetchAllPages(
      async (page, size) => (await pointsApi.list({ year, page, size })).data,
      { key: (item) => item.point_id },
    );
    return {
      ...result,
      items: result.items.sort(
        (a, b) => b.occurred_at.localeCompare(a.occurred_at) || b.point_id - a.point_id,
      ),
    };
  });
  useDataChanged("points", points.reload);
  const rules = useKeyedLoad(String(year), () => pointsApi.listRules({ year, is_active: true }));

  const [kindFilter, setKindFilter] = useState<"" | PointType>("");
  const items = points.data?.items ?? [];
  const visibleItems = kindFilter ? items.filter((item) => item.type === kindFilter) : items;
  const emptyMessage =
    items.length > 0
      ? `선택한 구분(${kindFilter === "MERIT" ? "상점" : "벌점"}) 내역이 없습니다.`
      : `${year}학년도에 받은 상벌점이 없습니다.`;

  return (
    <SplitPage>
      <PageMain>
        <PageTitle>상벌점</PageTitle>
        {points.error ? <ErrorNotice onRetry={points.reload}>{points.error}</ErrorNotice> : null}
        {points.data?.truncated ? (
          <p className="font-body text-body-sm text-on-surface-variant">
            내역이 많아 {items.length}건만 보이며, 합계는 표시하지 않습니다.
          </p>
        ) : points.data ? (
          <PointsSummary items={items} />
        ) : null}
        {points.data || points.isLoading ? (
          <section
            aria-labelledby="points-history"
            className="lg:bg-surface-container-lowest lg:rounded-lg overflow-hidden flex flex-col max-lg:gap-gutter-sm"
          >
            <div className="lg:px-gutter-lg lg:py-gutter-md lg:border-b border-outline-variant/40 flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <h2
                  id="points-history"
                  className="font-title text-title-md lg:text-title-lg text-on-surface"
                >
                  {year}학년도 받은 내역
                </h2>
                {visibleItems.length > 0 ? (
                  <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                    {visibleItems.length}건
                  </span>
                ) : null}
              </div>
              <SegmentedControl
                label="상벌점 내역 구분"
                items={[
                  { label: "전체" },
                  { label: "상점 내역" },
                  { label: "벌점 내역", tone: "error" },
                ]}
                onChange={(index) =>
                  setKindFilter(index === 1 ? "MERIT" : index === 2 ? "DEMERIT" : "")
                }
              />
            </div>
            <div className="flex flex-col gap-gutter-sm lg:hidden">
              {points.isLoading ? (
                <EmptyCard>상벌점 내역을 불러오는 중입니다...</EmptyCard>
              ) : visibleItems.length === 0 ? (
                <EmptyCard>{emptyMessage}</EmptyCard>
              ) : (
                visibleItems.map((item) => (
                  <ListCard
                    key={item.point_id}
                    title={item.rule_name ?? item.reason}
                    caption={[
                      formatKstDate(item.occurred_at),
                      item.rule_name ? item.reason : null,
                      item.assigned_by_name,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                    trailing={
                      <Badge
                        tone={item.type === "MERIT" ? "primary" : "error"}
                        className="shrink-0 whitespace-nowrap tabular-nums"
                      >
                        {item.type === "MERIT" ? "상점" : "벌점"}{" "}
                        {signedPoints(item.type, item.points)}
                      </Badge>
                    }
                  />
                ))
              )}
            </div>
            <div className="overflow-x-auto max-lg:hidden">
              <table className="w-full border-collapse text-left">
                <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                  <tr>
                    {columns.map((item) => (
                      <th
                        key={item.caption}
                        scope="col"
                        className={cn(
                          "px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant whitespace-nowrap",
                          item.className,
                        )}
                      >
                        {item.caption}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/30">
                  {points.isLoading ? (
                    <EmptyRow colSpan={columns.length}>상벌점 내역을 불러오는 중입니다...</EmptyRow>
                  ) : visibleItems.length === 0 ? (
                    <EmptyRow colSpan={columns.length}>{emptyMessage}</EmptyRow>
                  ) : (
                    visibleItems.map((item) => (
                      <tr key={item.point_id}>
                        <td className="px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap">
                          {formatKstDate(item.occurred_at)}
                        </td>
                        <td className="px-gutter-md py-gutter-sm whitespace-nowrap">
                          <TypeBadge type={item.type} />
                        </td>
                        <td className="px-gutter-md py-gutter-sm">
                          <div className="font-title text-title-md text-on-surface">
                            {item.rule_name ?? item.reason}
                          </div>
                          {item.rule_name && item.reason ? (
                            <div className="font-body text-body-sm text-on-surface-variant">
                              {item.reason}
                            </div>
                          ) : null}
                        </td>
                        <td
                          className={cn(
                            "px-gutter-md py-gutter-sm font-title text-title-md text-right tabular-nums whitespace-nowrap",
                            item.type === "MERIT" ? "text-primary" : "text-error",
                          )}
                        >
                          {signedPoints(item.type, item.points)}
                        </td>
                        <td className="px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                          {item.assigned_by_name ?? "—"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}
      </PageMain>
      <SidePanel label="상벌점 항목" className="lg:w-[280px] xl:w-[380px]">
        <div className="flex flex-col gap-gutter-sm lg:gap-gutter-lg">
          <h2 className="pb-gutter-xs lg:pb-gutter-md border-b border-outline-variant/40 font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface">
            상벌점 항목
          </h2>
          {rules.error ? <ErrorNotice onRetry={rules.reload}>{rules.error}</ErrorNotice> : null}
          {rules.isLoading ? (
            <p role="status" className="font-body text-body-sm text-on-surface-variant">
              상벌점 항목을 불러오는 중입니다...
            </p>
          ) : null}
          {rules.data?.length === 0 ? (
            <p className="font-body text-body-sm text-on-surface-variant">
              {year}학년도에 등록된 상벌점 항목이 없습니다.
            </p>
          ) : null}
          {rules.data && rules.data.length > 0 ? (
            <ul className="divide-y divide-outline-variant/40">
              {rules.data.map((rule) => (
                <li
                  key={rule.id}
                  className="py-gutter-xs lg:py-gutter-sm first:pt-0 last:pb-0 flex items-center justify-between gap-gutter-sm"
                >
                  <span className="font-body text-body-md text-on-surface">{rule.name}</span>
                  <Badge
                    tone={rule.type === "MERIT" ? "primary" : "error"}
                    className="tabular-nums shrink-0 max-lg:py-0.5"
                  >
                    {signedPoints(rule.type, rule.points)}
                  </Badge>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </SidePanel>
    </SplitPage>
  );
}

function PointsSummary({ items }: { items: PointView[] }) {
  const merit = sumPoints(items, "MERIT");
  const demerit = sumPoints(items, "DEMERIT");
  const netDemerit = Math.max(0, demerit - merit);
  const nextLevel = alertLevels.find((level) => netDemerit < level);

  return (
    <Card aria-label="상벌점 합계" className="gap-gutter-sm">
      <div className="grid grid-cols-3 gap-gutter-sm">
        <StatTile
          label="상점"
          value={signedPoints("MERIT", merit)}
          valueClass="text-primary"
          size="lg"
        />
        <StatTile
          label="벌점"
          value={signedPoints("DEMERIT", demerit)}
          valueClass="text-error"
          size="lg"
        />
        <StatTile label="순벌점" value={`${netDemerit}점`} size="lg" />
      </div>
      <p className="font-body text-body-sm lg:text-body-md text-on-surface-variant text-pretty tabular-nums">
        순벌점은 벌점에서 상점을 뺀 점수이고, {alertLevels.join("점과 ")}점이 되면 담임·부담임
        선생님께 알림이 갑니다.
        {nextLevel !== undefined ? ` 다음 알림까지 ${nextLevel - netDemerit}점 남았습니다.` : ""}
      </p>
    </Card>
  );
}

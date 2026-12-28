"use client";

import { useCallback, useEffect, useState } from "react";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageMain, PageTitle, SidePanel, SplitPage } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { EmptyCard, ListCard } from "@/components/ui/list-card";
import { StatCard, StatTile, type Stat } from "@/components/ui/stat-card";
import { EmptyRow } from "@/components/ui/table-rows";
import { ApiError, apiGet, pointsApi, useAcademicYear } from "@/lib/api";
import type { PointView, RuleView } from "@/lib/api/endpoints/points";
import { cn } from "@/lib/cn";

const columns: Array<{ caption: string; className?: string }> = [
  { caption: "발생일", className: "whitespace-nowrap" },
  { caption: "구분", className: "whitespace-nowrap" },
  { caption: "생활규정 항목" },
  { caption: "반영 영역", className: "whitespace-nowrap" },
  { caption: "인증 반영 여부", className: "whitespace-nowrap" },
  { caption: "점수", className: "text-right whitespace-nowrap" },
  { caption: "부여 교사", className: "whitespace-nowrap" },
];

type PointViewWithReflection = PointView & {
  related_area?: string | null;
  is_reflected?: boolean | null;
};

function getReflectedArea(item: PointViewWithReflection, rulesByName: Map<string, RuleView>): string {
  if (item.related_area && item.related_area.trim()) return item.related_area.trim();
  const matched = item.rule_name ? rulesByName.get(item.rule_name) : undefined;
  if (matched?.related_area && matched.related_area.trim()) return matched.related_area.trim();
  return "인성/직업의식";
}

function isPointReflected(item: PointViewWithReflection): boolean {
  if (typeof item.is_reflected === "boolean") return item.is_reflected;
  return Number.isFinite(item.points) && Math.abs(item.points) > 0;
}

const tileClasses = ["bg-primary-soft/60", "bg-error-container/60", "bg-surface-container-low"];

function formatScore(type: PointView["type"], value: number): string {
  const abs = Math.abs(value);
  return type === "MERIT" ? `+${abs}` : `−${abs}`;
}

export function StudentPointsView() {
  const { year } = useAcademicYear();
  const [items, setItems] = useState<PointView[]>([]);
  const [rules, setRules] = useState<RuleView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadKey((key) => key + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [pointsRes, rulesRes] = await Promise.all([
          pointsApi.list({ year: year || undefined, page: 1, size: 100 }),
          apiGet<RuleView[]>("/merit/rules", { year: year || undefined, is_active: true }),
        ]);
        if (cancelled) return;
        setItems(Array.isArray(pointsRes.data?.items) ? pointsRes.data.items : []);
        setRules(Array.isArray(rulesRes) ? rulesRes : []);
        setError(null);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : "상벌점 내역을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [year, reloadKey]);

  const rulesByName = new Map<string, RuleView>();
  for (const rule of rules) {
    rulesByName.set(rule.name, rule);
  }

  const totalMerit = items
    .filter((item) => item.type === "MERIT")
    .reduce((sum, item) => sum + Math.abs(item.points), 0);
  const totalDemerit = items
    .filter((item) => item.type === "DEMERIT")
    .reduce((sum, item) => sum + Math.abs(item.points), 0);
  const netScore = totalMerit - totalDemerit;
  const netDemerit = Math.max(0, totalDemerit - totalMerit);
  const nextThreshold = netDemerit < 10 ? 10 : netDemerit < 20 ? 20 : null;
  const remainToNext = nextThreshold !== null ? nextThreshold - netDemerit : 0;

  const stats: Stat[] = [
    {
      title: "상점",
      icon: "add_circle",
      iconClass: "bg-primary-soft text-primary",
      value: `+${totalMerit}`,
      valueClass: "text-primary",
    },
    {
      title: "벌점",
      icon: "remove_circle",
      iconClass: "bg-error-container text-error",
      value: totalDemerit > 0 ? `−${totalDemerit}` : "0",
      valueClass: "text-error",
    },
    {
      title: "상벌점 합산",
      icon: "balance",
      iconClass: "bg-serenity-soft text-on-serenity-soft",
      value: netScore > 0 ? `+${netScore}` : netScore < 0 ? `−${Math.abs(netScore)}` : "0",
    },
    {
      title: "순벌점 누적",
      icon: "warning",
      iconClass: "bg-warning-container text-warning",
      value: String(netDemerit),
      unit: "점",
    },
  ];

  return (
    <SplitPage>
      <PageMain>
        <div className="flex flex-col gap-gutter-sm">
          <Breadcrumb items={["학생", "상벌점"]} />
          <PageTitle>내 상벌점 내역</PageTitle>
        </div>
        {error ? (
          <div
            role="alert"
            className="rounded-md bg-error-container text-error px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm font-body text-body-sm"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void load()}
              className="font-label text-label-md underline shrink-0"
            >
              다시 시도
            </button>
          </div>
        ) : null}
        <section
          aria-label="상벌점 요약 지표"
          className="grid grid-cols-4 gap-gutter-md items-stretch max-lg:hidden"
        >
          {stats.map((stat) => (
            <StatCard key={stat.title} {...stat} />
          ))}
        </section>
        <Card aria-label="벌점 알림 기준 안내" className="gap-gutter-sm lg:py-gutter-md!">
          <div className="grid grid-cols-3 gap-gutter-sm lg:hidden">
            {stats.slice(0, 3).map((stat, index) => (
              <StatTile
                key={stat.title}
                label={stat.title}
                value={stat.value}
                valueClass={stat.valueClass}
                size="lg"
                className={tileClasses[index]}
              />
            ))}
          </div>
          <dl className="divide-y divide-outline-variant/40 max-lg:pt-gutter-xs">
            <div className="py-gutter-xs lg:pt-0 lg:pb-gutter-sm flex items-center justify-between gap-gutter-sm">
              <dt className="font-label text-label-md text-on-surface-variant">알림 기준</dt>
              <dd className="font-body text-body-sm lg:text-body-md text-on-surface tabular-nums">
                10점 · 20점 정담임·부담임
              </dd>
            </div>
            <div className="pt-gutter-xs lg:pt-gutter-sm flex items-center justify-between gap-gutter-sm">
              <dt className="font-label text-label-md text-on-surface-variant">
                다음 단계까지<span className="lg:hidden"> (순벌점 {netDemerit}점)</span>
              </dt>
              <dd className="font-label text-label-lg lg:font-title lg:text-title-md text-warning tabular-nums">
                {nextThreshold !== null ? `${remainToNext}점 (${nextThreshold}점 도달)` : "최고 단계 도달"}
              </dd>
            </div>
          </dl>
        </Card>
        <section
          aria-label="부여 이력"
          className="lg:bg-surface-container-lowest lg:rounded-lg overflow-hidden flex flex-col max-lg:gap-gutter-sm"
        >
          <div className="lg:px-gutter-lg lg:py-gutter-md lg:border-b border-outline-variant/40 flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md lg:text-title-lg text-on-surface">부여 이력</h2>
            <span className="font-label text-label-md text-on-surface-variant tabular-nums">
              {loading ? "불러오는 중..." : `${items.length}건`}
            </span>
          </div>
          <div className="flex flex-col gap-gutter-sm lg:hidden">
            {loading ? (
              <EmptyCard>상벌점 내역을 불러오는 중입니다...</EmptyCard>
            ) : items.length === 0 ? (
              <EmptyCard>부여된 상벌점 내역이 없습니다.</EmptyCard>
            ) : (
              items.map((item) => {
                const area = getReflectedArea(item, rulesByName);
                const reflected = isPointReflected(item);
                return (
                  <ListCard
                    key={item.point_id}
                    title={item.rule_name ?? item.reason}
                    caption={`${item.occurred_at} · ${item.assigned_by_name ?? "교사"} · ${area}`}
                    trailing={
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <Badge
                          tone={item.type === "MERIT" ? "primary" : "error"}
                          size="sm"
                          className="text-label-md! tabular-nums"
                        >
                          {item.type === "MERIT" ? "상점" : "벌점"}{" "}
                          {formatScore(item.type, item.points)}
                        </Badge>
                        <Badge tone={reflected ? "success" : "neutral"} size="sm">
                          {reflected ? "인증 반영" : "미반영"}
                        </Badge>
                      </div>
                    }
                  />
                );
              })
            )}
          </div>
          <div className="max-lg:hidden">
            <table className="w-full border-collapse text-left">
              <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                <tr>
                  {columns.map((item) => (
                    <th
                      key={item.caption}
                      scope="col"
                      className={cn(
                        "px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant",
                        item.className,
                      )}
                    >
                      {item.caption}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30">
                {loading ? (
                  <EmptyRow colSpan={columns.length}>상벌점 내역을 불러오는 중입니다...</EmptyRow>
                ) : items.length === 0 ? (
                  <EmptyRow colSpan={columns.length}>부여된 상벌점 내역이 없습니다.</EmptyRow>
                ) : (
                  items.map((item) => {
                    const area = getReflectedArea(item, rulesByName);
                    const reflected = isPointReflected(item);
                    return (
                      <tr
                        key={item.point_id}
                        className="hover:bg-surface-container-low/50 transition-colors duration-state-change"
                      >
                        <td className="px-gutter-md py-gutter-md font-body text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap">
                          {item.occurred_at}
                        </td>
                        <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                          <Badge tone={item.type === "MERIT" ? "primary" : "error"}>
                            {item.type === "MERIT" ? "상점" : "벌점"}
                          </Badge>
                        </td>
                        <td className="px-gutter-md py-gutter-md font-title text-title-md text-on-surface">
                          <div>{item.rule_name ?? item.reason}</div>
                          {item.rule_name && item.reason ? (
                            <div className="font-body text-body-sm text-on-surface-variant font-normal">
                              {item.reason}
                            </div>
                          ) : null}
                        </td>
                        <td className="px-gutter-md py-gutter-md font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                          {area}
                        </td>
                        <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                          <Badge tone={reflected ? "success" : "neutral"}>
                            {reflected ? "반영" : "미반영"}
                          </Badge>
                        </td>
                        <td
                          className={cn(
                            "px-gutter-md py-gutter-md font-title text-title-md text-right tabular-nums whitespace-nowrap",
                            item.type === "MERIT" ? "text-primary" : "text-error",
                          )}
                        >
                          {formatScore(item.type, item.points)}
                        </td>
                        <td className="px-gutter-md py-gutter-md font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                          {item.assigned_by_name ?? "—"}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </PageMain>
      <SidePanel label="생활규정 주요 항목 패널" className="lg:w-[380px]">
        <div className="flex flex-col gap-gutter-sm lg:gap-gutter-lg">
          <div className="pb-gutter-xs lg:pb-gutter-md border-b border-outline-variant/40">
            <span className="font-label text-label-sm lg:text-label-md text-on-surface-variant">
              생활규정 기준
            </span>
            <h2 className="font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface lg:mt-0.5">
              생활규정 주요 항목
            </h2>
          </div>
          {rules.length === 0 ? (
            <p className="font-body text-body-sm text-on-surface-variant">
              {loading ? "불러오는 중..." : "등록된 생활규정 항목이 없습니다."}
            </p>
          ) : (
            <ul className="divide-y divide-outline-variant/40">
              {rules.map((rule) => (
                <li
                  key={rule.id}
                  className="py-gutter-xs lg:py-gutter-sm first:pt-0 last:pb-0 flex items-center justify-between gap-gutter-sm"
                >
                  <span className="font-body text-body-md text-on-surface">{rule.name}</span>
                  <Badge
                    tone={rule.type === "MERIT" ? "primary" : "error"}
                    className="tabular-nums shrink-0 max-lg:py-0.5"
                  >
                    {rule.type === "MERIT"
                      ? `+${Math.abs(rule.points)}`
                      : `−${Math.abs(rule.points)}`}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div
          role="note"
          className="rounded-lg bg-info-container/60 p-gutter-md flex items-start gap-gutter-sm max-lg:hidden"
        >
          <Icon name="info" className="text-[18px] text-info mt-0.5 shrink-0" />
          <p className="font-body text-body-sm text-on-info-container text-pretty">
            순벌점(벌점 − 상점) 기준 10점·20점 도달 시 정담임·부담임에게 알림이 전송됩니다.
          </p>
        </div>
      </SidePanel>
    </SplitPage>
  );
}

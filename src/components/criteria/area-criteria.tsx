"use client";

import { useState } from "react";
import {
  describeRuleRows,
  mapCriteriaAreas,
  toScoringTypeLabel,
  type CriteriaAreaModel,
  type CriteriaItemModel,
} from "@/app/admin/criteria/areas";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { ErrorNotice } from "@/components/ui/error-notice";
import { EmptyCard } from "@/components/ui/list-card";
import { criteriaApi } from "@/lib/api";
import { cn } from "@/lib/cn";
import { findCriteriaPdf } from "@/lib/criteria-pdf";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";

/** 영역을 고르면 그 영역의 항목과 점수표를 보인다. */
export function AreaCriteria({
  year,
  grade,
  onOpenPdf,
}: {
  year: number;
  grade: number;
  onOpenPdf: () => void;
}) {
  const tree = useKeyedLoad(`${year}:${grade}`, async () => {
    const res = await criteriaApi.getTree({ year, grade });
    return mapCriteriaAreas(res.areas as Array<Record<string, unknown>>);
  });
  const [pickedId, setPickedId] = useState<number | null>(null);

  if (tree.isLoading) return <EmptyCard>인증 기준을 불러오는 중입니다...</EmptyCard>;
  if (!tree.data) return <ErrorNotice onRetry={tree.reload}>{tree.error}</ErrorNotice>;
  if (tree.data.length === 0) {
    return (
      <Card className="items-start gap-gutter-md">
        <p className="font-body text-body-lg text-on-surface">
          {year}학년도 {grade}학년 인증 기준이 아직 등록되지 않았습니다.
        </p>
        {findCriteriaPdf(year, grade) ? (
          <Button variant="secondary" size="cta" onClick={onOpenPdf}>
            PDF 원본 보기
          </Button>
        ) : null}
      </Card>
    );
  }

  const areas = tree.data;
  const selected = areas.find((area) => area.area_id === pickedId) ?? areas[0];

  return (
    <>
      <AreaPicker areas={areas} selected={selected} onSelect={setPickedId} />
      <AreaDetail area={selected} />
    </>
  );
}

function AreaPicker({
  areas,
  selected,
  onSelect,
}: {
  areas: CriteriaAreaModel[];
  selected: CriteriaAreaModel;
  onSelect: (areaId: number) => void;
}) {
  const total = areas.reduce((sum, area) => sum + area.max_score, 0);

  return (
    <Card aria-label="인증 영역" className="gap-gutter-md">
      <p className="font-body text-body-md lg:text-body-lg text-on-surface-variant tabular-nums">
        {areas.length}개 영역, 모두 합해{" "}
        <strong className="font-title text-title-lg text-on-surface">{total}점</strong>
      </p>
      {/* 아래 목록에 같은 점수가 글자로 있다. */}
      <div aria-hidden="true" className="flex gap-0.5 h-3 rounded-full overflow-hidden">
        {areas.map((area) => (
          <span
            key={area.area_id}
            style={{ flexGrow: area.max_score }}
            className={cn(
              "basis-0 transition-colors duration-state-change",
              area === selected ? "bg-primary" : "bg-serenity/45",
            )}
          />
        ))}
      </div>
      <div
        role="group"
        aria-label="영역 고르기"
        className="grid gap-gutter-xs lg:grid-flow-col lg:auto-cols-fr lg:gap-gutter-sm"
      >
        {areas.map((area) => {
          const active = area === selected;
          return (
            <button
              key={area.area_id}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(area.area_id)}
              className={cn(
                "min-h-12 px-gutter-md py-gutter-sm rounded-md flex items-center justify-between gap-x-gutter-sm lg:flex-col lg:items-start text-left transition-colors duration-state-change",
                "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary",
                active
                  ? "bg-serenity-soft text-on-serenity-soft"
                  : "text-on-surface hover:bg-surface-container-low",
              )}
            >
              <span className="font-title text-title-md break-keep">{area.name}</span>
              <span className="font-body text-body-md tabular-nums whitespace-nowrap">
                {area.max_score}점
                {area.ratio !== null ? ` · ${area.ratio}%` : ""}
              </span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}

function AreaDetail({ area }: { area: CriteriaAreaModel }) {
  const items = area.items.filter((item) => item.is_active);

  return (
    <Card aria-label={`${area.name} 세부 항목`} className="gap-gutter-md">
      <CardHeader title={area.name}>
        <span className="font-body text-body-md lg:text-body-lg text-on-surface-variant tabular-nums">
          항목 {items.length}개 · 최대 {area.max_score}점
        </span>
      </CardHeader>
      {area.description ? (
        <p className="font-body text-body-lg text-on-surface-variant text-pretty break-keep">
          {area.description}
        </p>
      ) : null}
      {items.length === 0 ? (
        <p className="font-body text-body-lg text-on-surface-variant">
          등록된 세부 항목이 없습니다.
        </p>
      ) : (
        <ul className="divide-y divide-outline-variant/40">
          {items.map((item) => (
            <ItemRow key={item.item_id} item={item} />
          ))}
        </ul>
      )}
    </Card>
  );
}

function ItemRow({ item }: { item: CriteriaItemModel }) {
  const rows = describeRuleRows(item.scoring_type, item.rule_config);

  return (
    <li className="py-gutter-md first:pt-0 last:pb-0 grid gap-gutter-sm lg:grid-cols-2 lg:gap-gutter-lg">
      <div className="min-w-0 flex flex-col gap-gutter-xs">
        <h3 className="font-title text-title-lg text-on-surface break-keep">{item.name}</h3>
        <p className="font-body text-body-md text-on-surface-variant tabular-nums">
          <strong className="font-title text-title-md text-primary">최대 {item.max_score}점</strong>
          {" · "}
          {toScoringTypeLabel(item.scoring_type)}
        </p>
      </div>
      {rows.length > 0 ? (
        <dl className="self-start rounded-md bg-surface-container-low divide-y divide-outline-variant/40">
          {rows.map(({ label, value }, index) => (
            <div
              key={`${label}-${index}`}
              className="px-gutter-md py-gutter-sm flex items-baseline justify-between gap-gutter-md"
            >
              <dt className="min-w-0 font-body text-body-lg text-on-surface break-keep">{label}</dt>
              <dd className="font-title text-title-md text-on-surface tabular-nums whitespace-nowrap">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
    </li>
  );
}

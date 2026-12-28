"use client";

import { useCallback, useEffect, useState } from "react";
import { DialogButton } from "@/components/dialogs/dialog-button";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { usePanelScroll } from "@/components/shell/use-panel-scroll";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ListCard } from "@/components/ui/list-card";
import { Switch } from "@/components/ui/switch";
import { EmptyRow, SelectableRow } from "@/components/ui/table-rows";
import { apiPatch, criteriaApi, useAcademicYear } from "@/lib/api";
import type { ThresholdView } from "@/lib/api/endpoints/criteria";
import type { YearStatus } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import {
  describeGradeBands,
  formatRates,
  mapCriteriaAreas,
  normalizeRuleTable,
  toScoringTypeName,
  type CriteriaAreaModel,
  type CriteriaItemModel,
} from "./areas";
import { ItemForm } from "./item-form";

function summarizeItemScoring(item: CriteriaItemModel): string {
  const cfg = item.rule_config;
  if (item.scoring_type === 2) {
    return `회차 ${formatRates(cfg)}%`;
  }
  if (item.scoring_type === 3 || item.scoring_type === 8) {
    const rows = normalizeRuleTable(cfg?.table ?? cfg?.rubric ?? cfg?.brackets);
    if (rows.length > 0) {
      const preview = rows
        .slice(0, 3)
        .map((row) => `${row.label} ${row.score}`)
        .join(" / ");
      return rows.length > 3 ? `${preview} 외 ${rows.length - 3}` : preview;
    }
  }
  const single = cfg?.fixed_score ?? cfg?.score ?? cfg?.base_score;
  if (single !== undefined && single !== null && Number.isFinite(Number(single))) {
    return `기본 ${Number(single)}점`;
  }
  const unit = cfg?.unit_score ?? cfg?.unit_rate ?? cfg?.score_per_count;
  if (unit !== undefined && unit !== null && Number.isFinite(Number(unit))) {
    return `단위 ${Number(unit)}점`;
  }
  return item.requires_evidence ? "증빙 필수" : "증빙 선택";
}

const headClass =
  "px-gutter-sm py-gutter-sm font-label text-label-md text-on-surface-variant whitespace-nowrap";
const cellClass = "px-gutter-sm py-gutter-sm whitespace-nowrap";

export function CriteriaWorkspace() {
  const { year, setYear, years, yearItems, refreshYears } = useAcademicYear();
  const { open } = useDialog();
  const { panelRef, scrollToPanel } = usePanelScroll();

  const [grade, setGrade] = useState<number>(2);
  const [areas, setAreas] = useState<CriteriaAreaModel[]>([]);
  const [thresholds, setThresholds] = useState<ThresholdView[]>([]);
  const [selectedAreaId, setSelectedAreaId] = useState<number | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<number | null>(null);
  const [includeInactive, setIncludeInactive] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTree = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [tree, thresholdRows] = await Promise.all([
        criteriaApi.getTree({ year, grade, include_inactive: includeInactive }),
        criteriaApi.getThresholds({ year, grade }).catch(() => [] as ThresholdView[]),
      ]);
      const mapped = mapCriteriaAreas(tree.areas as Array<Record<string, unknown>>);
      setAreas(mapped);
      setThresholds(thresholdRows);
      setSelectedAreaId((prev) =>
        prev && mapped.some((a) => a.area_id === prev) ? prev : mapped[0]?.area_id ?? null,
      );
      setSelectedItemId((prev) => {
        const allItems = mapped.flatMap((a) => a.items);
        if (prev && allItems.some((i) => i.item_id === prev)) return prev;
        return mapped[0]?.items[0]?.item_id ?? null;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "평가 기준표를 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }, [year, grade, includeInactive]);

  useEffect(() => {
    queueMicrotask(() => {
      void loadTree();
    });
  }, [loadTree]);

  const area = areas.find((a) => a.area_id === selectedAreaId) ?? areas[0] ?? null;
  const selectedItem =
    area?.items.find((i) => i.item_id === selectedItemId) ?? area?.items[0] ?? null;
  const areaThreshold = area
    ? thresholds.find((t) => t.area_id === area.area_id) ?? null
    : null;

  function selectArea(next: CriteriaAreaModel) {
    setSelectedAreaId(next.area_id);
    setSelectedItemId(next.items[0]?.item_id ?? null);
  }

  async function toggleItemActive(item: CriteriaItemModel, nextActive: boolean) {
    try {
      await apiPatch(`/criteria/items/${item.item_id}`, { is_active: nextActive });
      await loadTree();
    } catch (err) {
      setError(err instanceof Error ? err.message : "항목 활성 상태 변경에 실패했습니다.");
    }
  }

  async function deactivateItem(item: CriteriaItemModel) {
    try {
      await criteriaApi.deactivateItem(item.item_id);
      await loadTree();
    } catch (err) {
      setError(err instanceof Error ? err.message : "항목 비활성화에 실패했습니다.");
    }
  }

  async function changeYearStatus(nextStatus: YearStatus) {
    if (nextStatus === selectedYearMeta?.status) return;
    if (
      nextStatus === "CLOSED" &&
      !window.confirm(`${year}학년도를 마감(CLOSED)하면 읽기 전용이 되며 되돌릴 수 없습니다. 계속할까요?`)
    ) {
      return;
    }
    setError(null);
    try {
      await criteriaApi.changeYear(year, { status: nextStatus });
      await refreshYears();
      await loadTree();
    } catch (err) {
      setError(err instanceof Error ? err.message : "학년도 상태 변경에 실패했습니다.");
    }
  }

  function handleDeleteYear() {
    const targetYear = year;
    open("delete-confirm", {
      data: {
        target: `${targetYear}학년도`,
        description: `학생 실데이터가 없는 경우 복제된 영역·항목·급간·규정 및 미확정 진급 배치와 함께 ${targetYear}학년도를 삭제합니다.`,
      },
      onSubmit: async () => {
        await criteriaApi.deleteYear(targetYear);
        await refreshYears();
        const remaining = years.filter((y) => y !== targetYear);
        if (remaining.length > 0) {
          setYear(remaining[0]);
        }
      },
    });
  }

  function handleCreateArea() {
    open("area-create" as never, {
      data: {
        year,
        defaultGrade: grade,
        onSaved: async (createdAreaId: number) => {
          await loadTree();
          setSelectedAreaId(createdAreaId);
          setSelectedItemId(null);
        },
      },
    });
  }

  function handleDeleteArea() {
    if (!area) return;
    const targetArea = area;
    open("delete-confirm", {
      data: {
        target: `「${targetArea.name}」 영역`,
        description: `「${targetArea.name}」 영역과 하위 평가 항목·급간 설정을 삭제합니다. 제출된 실적이나 상벌점 연계가 있으면 삭제되지 않습니다.`,
      },
      onSubmit: async () => {
        await criteriaApi.deleteArea(targetArea.area_id);
        setSelectedAreaId(null);
        setSelectedItemId(null);
        await loadTree();
      },
    });
  }

  function handleOpenAreaWeights() {
    open("area-weights" as never, {
      data: {
        year,
        grade,
        areas,
        onSaved: loadTree,
      },
    });
  }

  const displayYears = years.length > 0 ? years : [year];
  const selectedYearMeta = yearItems.find((y) => y.year === year);
  const isClosedYear = selectedYearMeta?.status === "CLOSED";

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex flex-wrap items-center gap-gutter-xs">
          {displayYears.map((value) => {
            const meta = yearItems.find((y) => y.year === value);
            const active = value === year;
            return active ? (
              <div
                key={value}
                className="inline-flex items-center gap-gutter-xs px-gutter-sm lg:px-gutter-md py-1 rounded-sm lg:rounded-md bg-surface-container-lowest border border-outline-variant/60"
              >
                <span className="font-label lg:font-title text-label-lg lg:text-title-md text-on-surface tabular-nums">
                  {value} 학년도
                </span>
                <Badge tone={meta?.status === "ACTIVE" ? "success" : "neutral"} className="py-0.5!">
                  {meta?.status ?? "조회"}
                </Badge>
              </div>
            ) : (
              <button
                key={value}
                type="button"
                onClick={() => setYear(value)}
                className="px-gutter-sm py-gutter-xs rounded-md text-on-surface-variant hover:bg-surface-container font-label text-label-md tabular-nums"
              >
                {value}학년도
              </button>
            );
          })}
          {selectedYearMeta && selectedYearMeta.status !== "CLOSED" ? (
            <select
              aria-label={`${year}학년도 상태 변경`}
              value={selectedYearMeta.status}
              onChange={(event) => void changeYearStatus(event.target.value as YearStatus)}
              className="min-h-8 pl-gutter-sm pr-gutter-lg py-0.5 rounded-md border border-outline-variant/60 bg-surface-container-lowest font-label text-label-sm text-on-surface"
            >
              <option value="ACTIVE">활성 (ACTIVE)</option>
              <option value="GRACE_PERIOD">유예 (GRACE_PERIOD)</option>
              <option value="CLOSED">마감 (CLOSED)</option>
            </select>
          ) : null}
          {selectedYearMeta && selectedYearMeta.status !== "ACTIVE" ? (
            <Button
              variant="dangerText"
              size="sm"
              onClick={handleDeleteYear}
              className="gap-1"
            >
              <Icon name="delete" className="text-[16px]" />
              학년도 삭제
            </Button>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-gutter-xs">
          <label className="inline-flex items-center gap-gutter-xs font-body text-body-sm text-on-surface-variant mr-2">
            <input
              type="checkbox"
              checked={includeInactive}
              onChange={(event) => setIncludeInactive(event.target.checked)}
              className="rounded border-outline-variant text-primary focus:ring-primary"
            />
            비활성 포함
          </label>
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              open("monthly-close", {
                data: { year, onClosed: loadTree },
              })
            }
            className="gap-gutter-xs"
          >
            <Icon name="lock" className="text-[16px] text-primary" />
            3학년 월별 마감
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              open("award-register", {
                data: { onSaved: loadTree },
              })
            }
            className="gap-gutter-xs"
          >
            <Icon name="workspace_premium" className="text-[16px] text-primary" />
            공식 수여 등록
          </Button>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-md bg-error-container text-error p-gutter-md font-body text-body-sm"
        >
          {error}
        </div>
      ) : null}

      <div className="flex max-lg:flex-col items-stretch lg:items-start gap-gutter-md">
        <section
          aria-label="인증 영역 목록"
          className="lg:w-[210px] xl:w-[230px] shrink-0 lg:bg-surface-container-lowest rounded-lg lg:p-gutter-md flex flex-col gap-gutter-sm"
        >
          <select
            aria-label="대상 학년 선택"
            value={grade}
            onChange={(event) => setGrade(Number(event.target.value))}
            className="w-full min-h-9 pl-gutter-sm pr-gutter-lg py-gutter-xs rounded-md border border-outline-variant/50 bg-surface-container-low font-label text-label-md text-on-surface"
          >
            <option value={1}>1학년</option>
            <option value={2}>2학년</option>
            <option value={3}>3학년</option>
          </select>
          <ul className="flex lg:flex-col gap-1 max-lg:overflow-x-auto max-lg:pb-1">
            {areas.length === 0 ? (
              <li className="px-gutter-sm py-gutter-sm font-body text-body-sm text-on-surface-variant">
                {loading ? "영역 불러오는 중..." : "등록된 영역이 없습니다."}
              </li>
            ) : (
              areas.map((candidate) => {
                const current = candidate.area_id === area?.area_id;
                return (
                  <li key={candidate.area_id} className="shrink-0">
                    <button
                      type="button"
                      aria-current={current}
                      onClick={() => selectArea(candidate)}
                      className={cn(
                        "w-full flex items-center justify-between gap-gutter-xs px-gutter-sm py-gutter-sm rounded-sm lg:rounded-md whitespace-nowrap transition-colors",
                        current
                          ? "font-title text-title-md bg-primary-soft text-primary"
                          : "font-body text-body-md text-on-surface hover:bg-surface-container-low",
                      )}
                    >
                      <span className="truncate">{candidate.name}</span>
                      <span className="font-label text-label-md tabular-nums">
                        {candidate.max_score}
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
          <div className="flex flex-col gap-1 pt-gutter-xs border-t border-outline-variant/30">
            <Button
              variant="secondary"
              size="sm"
              disabled={isClosedYear}
              onClick={handleCreateArea}
              className="w-full justify-center gap-gutter-xs"
            >
              <Icon name="add" className="text-[16px] text-primary" />
              <span>영역 추가</span>
            </Button>
            {areas.length > 0 && !isClosedYear ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleOpenAreaWeights}
                className="w-full justify-center gap-gutter-xs"
              >
                <Icon name="percent" className="text-[16px] text-primary" />
                <span>영역 비율 일괄 수정</span>
              </Button>
            ) : null}
            {area ? (
              <>
                <DialogButton
                  dialog="area-edit"
                  dialogData={{
                    areaId: area.area_id,
                    name: area.name,
                    maxScore: area.max_score,
                    ratio: area.ratio,
                    description: area.description,
                    onSaved: loadTree,
                  }}
                  className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-md text-primary hover:bg-primary-soft font-label text-label-md"
                >
                  <Icon name="edit" className="text-[16px]" />
                  <span>선택 영역 수정</span>
                </DialogButton>
                <Button
                  variant="dangerText"
                  size="sm"
                  disabled={isClosedYear}
                  onClick={handleDeleteArea}
                  className="w-full justify-center gap-gutter-xs"
                >
                  <Icon name="delete" className="text-[16px]" />
                  <span>선택 영역 삭제</span>
                </Button>
              </>
            ) : null}
          </div>
        </section>

        <section
          aria-label="세부 평가 항목"
          className="flex-1 min-w-0 lg:bg-surface-container-lowest rounded-lg lg:p-gutter-md flex flex-col gap-gutter-sm lg:gap-gutter-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md lg:text-title-lg text-on-surface">
              {area ? `${area.name} · 세부 평가 항목` : "세부 평가 항목"}
              {area?.ratio != null ? (
                <span className="ml-2 font-label text-label-md text-on-surface-variant tabular-nums">
                  비율 {area.ratio}%
                </span>
              ) : null}
            </h2>
            {area ? (
              <Button
                variant="primary"
                size="sm"
                label="md"
                disabled={isClosedYear}
                onClick={() =>
                  open("item-edit", {
                    data: {
                      mode: "create",
                      areaId: area.area_id,
                      areaName: area.name,
                      defaultTargetGrade: grade,
                      onSaved: loadTree,
                    },
                  })
                }
                className="gap-gutter-xs"
              >
                <Icon name="add" className="text-[16px]" />
                항목 추가
              </Button>
            ) : null}
          </div>

          <div className="flex flex-col gap-gutter-sm lg:hidden">
            {(area?.items ?? []).map((item) => (
              <ListCard
                key={item.item_id}
                dense
                title={
                  <span className={cn(!item.is_active && "text-on-surface-variant")}>
                    {item.name}
                  </span>
                }
                caption={`${toScoringTypeName(item.scoring_type)} · 상한 ${item.max_score}점 · ${summarizeItemScoring(item)}`}
                trailing={
                  <Badge tone={item.is_active ? "success" : "neutral"} size="sm">
                    {item.is_active ? "활성" : "비활성"}
                  </Badge>
                }
                selected={item.item_id === selectedItem?.item_id}
                onSelect={() => {
                  setSelectedItemId(item.item_id);
                  scrollToPanel();
                }}
              />
            ))}
          </div>

          <div className="overflow-x-auto max-lg:hidden">
            <table className="w-full border-collapse text-left">
              <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                <tr>
                  <th scope="col" className={headClass}>
                    항목
                  </th>
                  <th scope="col" className={headClass}>
                    배점 유형
                  </th>
                  <th scope="col" className={headClass}>
                    배점 요약
                  </th>
                  <th scope="col" className={cn(headClass, "text-right")}>
                    상한
                  </th>
                  <th scope="col" className={cn(headClass, "text-center")}>
                    활성
                  </th>
                  <th scope="col" className={cn(headClass, "text-right")}>
                    <span className="sr-only">편집</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30">
                {loading ? (
                  <EmptyRow colSpan={6}>기준표를 불러오는 중...</EmptyRow>
                ) : !area ? (
                  <EmptyRow colSpan={6}>왼쪽에서 영역을 추가하거나 선택하세요.</EmptyRow>
                ) : area.items.length === 0 ? (
                  <EmptyRow colSpan={6}>등록된 평가 항목이 없습니다. 항목 추가로 등록하세요.</EmptyRow>
                ) : (
                  area.items.map((item) => {
                    const textClass = item.is_active ? "text-on-surface" : "text-on-surface-variant";
                    return (
                      <SelectableRow
                        key={item.item_id}
                        selected={item.item_id === selectedItem?.item_id}
                        onSelect={() => setSelectedItemId(item.item_id)}
                      >
                        <td className={cn(cellClass, "font-title text-title-md", textClass)}>
                          {item.name}
                        </td>
                        <td className={cellClass}>
                          <code
                            className={cn(
                              "inline-flex items-center px-1.5 py-0.5 rounded-sm bg-surface-container font-mono text-label-md",
                              textClass,
                            )}
                          >
                            {item.scoring_type} · {toScoringTypeName(item.scoring_type)}
                          </code>
                        </td>
                        <td className="px-gutter-sm py-gutter-sm font-body text-body-sm text-on-surface-variant max-w-[240px] truncate tabular-nums">
                          {summarizeItemScoring(item)}
                        </td>
                        <td
                          className={cn(
                            cellClass,
                            "text-right font-body text-body-md tabular-nums",
                            textClass,
                          )}
                        >
                          {item.max_score}
                        </td>
                        <td className={cn(cellClass, "text-center")}>
                          <Switch
                            key={`${item.item_id}-${String(item.is_active)}`}
                            aria-label={`${item.name} 활성`}
                            defaultChecked={item.is_active}
                            onCheckedChange={(enabled) => void toggleItemActive(item, enabled)}
                          />
                        </td>
                        <td className={cn(cellClass, "text-right")}>
                          <DialogButton
                            dialog="item-edit"
                            dialogData={{
                              mode: "edit",
                              areaId: area.area_id,
                              areaName: area.name,
                              item,
                              onSaved: loadTree,
                            }}
                            className="px-1.5 py-1 rounded-sm text-primary hover:bg-primary-soft font-label text-label-md"
                          >
                            편집
                          </DialogButton>
                        </td>
                      </SelectableRow>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {area ? (
            <div className="pt-gutter-sm border-t border-outline-variant/40 flex flex-wrap items-center justify-between gap-gutter-sm">
              <p className="font-body text-body-sm text-on-surface-variant tabular-nums text-pretty">
                등급 급간 — {describeGradeBands(area.max_score, areaThreshold)}
              </p>
              <DialogButton
                dialog="grade-bands"
                dialogData={{ year, grade, onSaved: loadTree }}
                className="px-gutter-sm py-1 rounded-md text-primary hover:bg-primary-soft font-label text-label-md shrink-0"
              >
                급간 설정
              </DialogButton>
            </div>
          ) : null}
        </section>

        <aside
          ref={panelRef}
          aria-label="세부 평가 항목 설정"
          className="lg:w-[280px] xl:w-[320px] shrink-0 bg-surface-container-lowest rounded-md lg:rounded-lg max-lg:border border-outline-variant/60 p-gutter-md flex flex-col gap-gutter-md"
        >
          {selectedItem ? (
            <>
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-title text-title-md lg:text-title-lg text-on-surface truncate">
                  {selectedItem.name}
                </h2>
                <span className="px-1.5 py-0.5 rounded-sm bg-primary-soft text-primary font-mono text-label-sm shrink-0">
                  #{selectedItem.item_id}
                </span>
              </div>
              <ItemForm
                key={`${selectedItem.item_id}-${selectedItem.is_active}-${selectedItem.max_score}-${selectedItem.scoring_type}`}
                item={selectedItem}
                onSaved={loadTree}
                onDeactivate={() => deactivateItem(selectedItem)}
              />
            </>
          ) : (
            <p className="font-body text-body-sm text-on-surface-variant">
              편집할 평가 항목을 선택하세요.
            </p>
          )}
        </aside>
      </div>
    </>
  );
}

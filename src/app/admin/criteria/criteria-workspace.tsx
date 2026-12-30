"use client";

import { useCallback, useEffect, useState } from "react";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { EmptyCard, ListCard } from "@/components/ui/list-card";
import { Switch } from "@/components/ui/switch";
import { EmptyRow } from "@/components/ui/table-rows";
import { ApiError, criteriaApi, useAcademicYear } from "@/lib/api";
import type { ThresholdView } from "@/lib/api/endpoints/criteria";
import type { YearStatus } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { useLatestRequest } from "@/lib/hooks/use-latest-request";
import {
  describeGradeBands,
  mapCriteriaAreas,
  summarizeRuleConfig,
  toScoringTypeLabel,
  type CriteriaAreaModel,
  type CriteriaItemModel,
} from "./areas";

type LoadedCriteria = {
  /** 어떤 학년도·학년·조건으로 불러왔는지 */
  key: string;
  areas: CriteriaAreaModel[];
  /** 급간만 불러오지 못했으면 null */
  thresholds: ThresholdView[] | null;
  error: string | null;
};

const yearStatusLabels: Record<YearStatus, string> = {
  ACTIVE: "운영 중",
  GRACE_PERIOD: "준비·유예",
  CLOSED: "마감",
};

function summarizeItemScoring(item: CriteriaItemModel): string {
  return (
    summarizeRuleConfig(item.scoring_type, item.rule_config, item.max_score) || "배점 규칙 미설정"
  );
}

const headClass =
  "px-gutter-xs xl:px-gutter-sm py-gutter-sm font-label text-label-md text-on-surface-variant whitespace-nowrap";
const cellClass = "px-gutter-xs xl:px-gutter-sm py-gutter-sm";

export function CriteriaWorkspace() {
  const { year, yearItems, isLoading: loadingYears, refreshYears } = useAcademicYear();
  const { open } = useDialog();
  const begin = useLatestRequest();

  const [grade, setGrade] = useState<number>(2);
  const [includeInactive, setIncludeInactive] = useState(true);
  const [result, setResult] = useState<LoadedCriteria | null>(null);
  const [selectedAreaId, setSelectedAreaId] = useState<number | null>(null);
  const [selectedItemIds, setSelectedItemIds] = useState<number[]>([]);
  const [togglingItemId, setTogglingItemId] = useState<number | null>(null);
  const [changingStatus, setChangingStatus] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const key = `${year}-${grade}-${includeInactive}`;
  const loadTree = useCallback(async () => {
    const isCurrent = begin();
    try {
      const [tree, thresholds] = await Promise.all([
        criteriaApi.getTree({ year, grade, include_inactive: includeInactive }),
        criteriaApi.getThresholds({ year, grade }).catch(() => null),
      ]);
      if (!isCurrent()) return;
      const areas = mapCriteriaAreas(tree.areas as Array<Record<string, unknown>>);
      setResult({ key, areas, thresholds, error: null });
    } catch (err) {
      if (!isCurrent()) return;
      const error = err instanceof ApiError ? err.message : "인증 기준을 불러오지 못했습니다.";
      setResult({ key, areas: [], thresholds: null, error });
    }
  }, [begin, key, year, grade, includeInactive]);

  useEffect(() => {
    void Promise.resolve().then(loadTree);
  }, [loadTree]);

  const loaded = result?.key === key ? result : null;
  const areas = loaded?.areas ?? [];
  const area = areas.find((a) => a.area_id === selectedAreaId) ?? areas[0] ?? null;
  const areaThreshold = loaded?.thresholds?.find((t) => t.area_id === area?.area_id) ?? null;

  // 학년도 목록을 받지 못하면 모든 해가 마감·생성일 없음으로 채워진다. 그 상태는 사실이 아니므로 보이지 않는다.
  const statusKnown = yearItems.some(
    (item) => item.status !== "CLOSED" || item.is_activated || item.created_at,
  );
  const yearStatus = statusKnown ? yearItems.find((item) => item.year === year)?.status : undefined;
  const readOnly = yearStatus === "CLOSED";

  function retryLoad() {
    setResult(null);
    void loadTree();
  }

  async function toggleItemActive(item: CriteriaItemModel, nextActive: boolean) {
    setTogglingItemId(item.item_id);
    setActionError(null);
    try {
      await criteriaApi.updateItem(item.item_id, { is_active: nextActive });
      await loadTree();
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : `「${item.name}」의 사용 여부를 바꾸지 못했습니다.`,
      );
    } finally {
      setTogglingItemId(null);
    }
  }

  async function changeYearStatus(nextStatus: YearStatus) {
    const message =
      nextStatus === "CLOSED"
        ? `${year}학년도를 마감할까요? 마감하면 이 화면에서 기준을 고칠 수 없고, 다시 열 수도 없습니다.`
        : `${year}학년도를 ‘${yearStatusLabels[nextStatus]}’ 상태로 바꿀까요? 모든 사용자에게 바로 적용되고, 로그인하면 ‘${yearStatusLabels.ACTIVE}’인 학년도가 먼저 열립니다.`;
    if (!window.confirm(message)) return;
    setChangingStatus(true);
    setActionError(null);
    try {
      await criteriaApi.changeYear(year, { status: nextStatus });
      await refreshYears();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "학년도 상태를 바꾸지 못했습니다.");
    } finally {
      setChangingStatus(false);
    }
  }

  function handleDeleteYear() {
    open("delete-confirm", {
      data: {
        title: `${year}학년도를 삭제할까요?`,
        target: `${year}학년도`,
        description: `${year}학년도와 그 해의 인증 영역·평가 항목·등급 급간·생활규정을 모두 삭제합니다. 되돌릴 수 없습니다. 학생 기록이 있는 학년도는 삭제되지 않습니다.`,
      },
      onSubmit: async () => {
        await criteriaApi.deleteYear(year);
        await refreshYears();
      },
    });
  }

  function handleCreateArea() {
    open("area-create", {
      data: {
        year,
        defaultGrade: grade,
        onSaved: async (createdAreaId: number) => {
          await loadTree();
          setSelectedAreaId(createdAreaId);
        },
      },
    });
  }

  function handleEditArea(target: CriteriaAreaModel) {
    open("area-edit", {
      data: {
        areaId: target.area_id,
        name: target.name,
        maxScore: target.max_score,
        ratio: target.ratio,
        description: target.description,
        onSaved: loadTree,
      },
    });
  }

  function handleDeleteArea(target: CriteriaAreaModel) {
    open("delete-confirm", {
      data: {
        title: "이 영역을 삭제할까요?",
        target: `「${target.name}」 영역`,
        description: `${year}학년도 「${target.name}」 영역과 그 안의 평가 항목 ${target.items.length}개, 등급 급간을 삭제합니다. 제출된 실적이나 연결된 상벌점이 있으면 삭제되지 않습니다.`,
      },
      onSubmit: async () => {
        await criteriaApi.deleteArea(target.area_id);
        await loadTree();
      },
    });
  }

  function handleDeleteItem(target: CriteriaItemModel) {
    open("delete-confirm", {
      data: {
        title: "이 세부 평가 항목을 삭제할까요?",
        target: `「${target.name}」`,
        description: `「${target.name}」 항목을 삭제합니다. 이미 학생 실적이 제출된 항목은 삭제되지 않습니다.`,
      },
      onSubmit: async () => {
        await criteriaApi.deleteItem(target.item_id, true);
        setSelectedItemIds((prev) => prev.filter((id) => id !== target.item_id));
        await loadTree();
      },
    });
  }

  function handleBulkDeleteItems(areaItems: CriteriaItemModel[]) {
    const targets = areaItems.filter((item) => selectedItemIds.includes(item.item_id));
    if (targets.length === 0) return;
    open("delete-confirm", {
      data: {
        title: `선택한 항목 ${targets.length}개를 삭제할까요?`,
        target: `${targets.length}개 항목`,
        description: `선택한 세부 평가 항목 ${targets.length}개를 삭제합니다. 이미 학생 실적이 제출된 항목은 건너뜁니다.`,
      },
      onSubmit: async () => {
        const results = await Promise.allSettled(
          targets.map((item) => criteriaApi.deleteItem(item.item_id, true)),
        );
        const deletedIds = new Set<number>();
        /** 까닭이 같은 항목끼리 묶어 한 줄로 알린다. */
        const failures = new Map<string, string[]>();
        results.forEach((result, index) => {
          const { item_id, name } = targets[index];
          if (result.status === "fulfilled") {
            deletedIds.add(item_id);
            return;
          }
          const reason =
            result.reason instanceof ApiError
              ? result.reason.message
              : "삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.";
          failures.set(reason, [...(failures.get(reason) ?? []), `「${name}」`]);
        });
        setActionError(
          failures.size > 0
            ? [
                `${targets.length}개 중 ${targets.length - deletedIds.size}개 항목을 삭제하지 못했습니다.`,
                ...[...failures].map(([reason, names]) => `${names.join(", ")}: ${reason}`),
              ].join("\n")
            : null,
        );
        setSelectedItemIds((prev) => prev.filter((id) => !deletedIds.has(id)));
        await loadTree();
      },
    });
  }

  function openItem(target: CriteriaAreaModel, item?: CriteriaItemModel) {
    open("item-edit", {
      data: {
        areaId: target.area_id,
        areaName: target.name,
        areas: areas.map((candidate) => ({
          area_id: candidate.area_id,
          name: candidate.name,
          max_score: candidate.max_score,
        })),
        item,
        defaultTargetGrade: grade,
        readOnly,
        onSaved: loadTree,
      },
    });
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          {!statusKnown ? (
            <>
              <span className="font-body text-body-sm text-on-surface-variant">
                {loadingYears
                  ? "학년도 상태를 확인하는 중..."
                  : `${year}학년도가 운영 중인지 확인하지 못했습니다.`}
              </span>
              <Button
                variant="secondary"
                size="sm"
                label="md"
                disabled={loadingYears}
                onClick={() => void refreshYears()}
              >
                다시 확인
              </Button>
            </>
          ) : yearStatus === "CLOSED" ? (
            <>
              <Badge tone="neutral">{yearStatusLabels.CLOSED}</Badge>
              <span className="font-body text-body-sm text-on-surface-variant">
                마감된 학년도라 볼 수만 있습니다.
              </span>
            </>
          ) : yearStatus ? (
            <label className="inline-flex items-center gap-gutter-sm font-label text-label-md text-on-surface-variant">
              {year}학년도 상태
              <select
                value={yearStatus}
                disabled={changingStatus}
                onChange={(event) => void changeYearStatus(event.target.value as YearStatus)}
                className="min-h-10 pl-gutter-sm pr-gutter-xl rounded-md border border-outline-variant/60 bg-surface-container-lowest font-label text-label-md text-on-surface"
              >
                {(Object.keys(yearStatusLabels) as YearStatus[]).map((status) => (
                  <option key={status} value={status}>
                    {yearStatusLabels[status]}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {yearStatus && yearStatus !== "ACTIVE" ? (
            <Button
              variant="dangerText"
              size="compact"
              label="md"
              onClick={handleDeleteYear}
              className="gap-1"
            >
              <Icon name="delete" className="text-[16px]" />
              {year}학년도 삭제
            </Button>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-gutter-xs">
          {!readOnly ? (
            <Button
              variant="secondary"
              size="compact"
              label="md"
              onClick={() =>
                open("ai-criteria-pdf", {
                  data: {
                    year,
                    defaultGrade: grade,
                    areas: areas.map((item) => ({
                      area_id: item.area_id,
                      name: item.name,
                      max_score: item.max_score,
                    })),
                    onSaved: loadTree,
                  },
                })
              }
              className="gap-gutter-xs"
            >
              <Icon name="auto_awesome" className="text-[16px] text-primary" />
              운영계획 PDF로 AI 기준 생성
            </Button>
          ) : null}
          <Button
            variant="secondary"
            size="compact"
            label="md"
            onClick={() => open("monthly-close", { data: { year } })}
            className="gap-gutter-xs"
          >
            <Icon name="lock" className="text-[16px] text-primary" />
            3학년 월별 마감
          </Button>
          <Button
            variant="secondary"
            size="compact"
            label="md"
            dialog="award-register"
            className="gap-gutter-xs"
          >
            <Icon name="workspace_premium" className="text-[16px] text-primary" />
            공식 수여 등록
          </Button>
        </div>
      </div>

      {actionError ? (
        <div
          role="alert"
          className="rounded-md bg-error-container text-error p-gutter-md font-body text-body-sm whitespace-pre-line wrap-anywhere"
        >
          {actionError}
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
            className="w-full min-h-10 pl-gutter-sm pr-gutter-lg py-gutter-xs rounded-md border border-outline-variant/50 bg-surface-container-low font-label text-label-md text-on-surface"
          >
            <option value={1}>1학년</option>
            <option value={2}>2학년</option>
            <option value={3}>3학년</option>
          </select>
          {areas.length > 0 ? (
            <ul className="flex lg:flex-col gap-1 max-lg:overflow-x-auto max-lg:pb-1">
              {areas.map((candidate) => {
                const current = candidate.area_id === area?.area_id;
                return (
                  <li key={candidate.area_id} className="shrink-0">
                    <button
                      type="button"
                      aria-current={current}
                      onClick={() => setSelectedAreaId(candidate.area_id)}
                      className={cn(
                        "w-full flex items-center justify-between gap-gutter-xs px-gutter-sm py-gutter-sm rounded-sm lg:rounded-md whitespace-nowrap transition-colors",
                        current
                          ? "font-title text-title-md bg-primary-soft text-primary"
                          : "font-body text-body-md text-on-surface hover:bg-surface-container-low",
                      )}
                    >
                      <span className="truncate">{candidate.name}</span>
                      <span className="font-label text-label-md tabular-nums">
                        {candidate.max_score}점
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
          {loaded && !loaded.error && !readOnly ? (
            <div className="flex flex-col gap-1 pt-gutter-xs border-t border-outline-variant/30">
              <Button
                variant="secondary"
                size="compact"
                label="md"
                onClick={handleCreateArea}
                className="gap-gutter-xs"
              >
                <Icon name="add" className="text-[16px] text-primary" />
                영역 추가
              </Button>
              {area ? (
                <>
                  <Button
                    variant="secondary"
                    size="compact"
                    label="md"
                    onClick={() =>
                      open("area-weights", { data: { year, grade, areas, onSaved: loadTree } })
                    }
                    className="gap-gutter-xs"
                  >
                    <Icon name="percent" className="text-[16px] text-primary" />
                    영역 비율 일괄 수정
                  </Button>
                  <div className="grid grid-cols-2 lg:grid-cols-1 gap-1">
                    <Button
                      variant="text"
                      size="compact"
                      label="md"
                      onClick={() => handleEditArea(area)}
                      className="gap-gutter-xs"
                    >
                      <Icon name="edit" className="text-[16px]" />
                      선택 영역 수정
                    </Button>
                    <Button
                      variant="dangerText"
                      size="compact"
                      label="md"
                      onClick={() => handleDeleteArea(area)}
                      className="gap-gutter-xs"
                    >
                      <Icon name="delete" className="text-[16px]" />
                      선택 영역 삭제
                    </Button>
                  </div>
                </>
              ) : null}
            </div>
          ) : null}
        </section>

        <section
          aria-label="세부 평가 항목"
          className="flex-1 min-w-0 lg:bg-surface-container-lowest rounded-lg lg:p-gutter-md flex flex-col gap-gutter-sm lg:gap-gutter-md"
        >
          {!loaded ? (
            <EmptyCard>
              {year}학년도 {grade}학년 인증 기준을 불러오는 중...
            </EmptyCard>
          ) : loaded.error ? (
            <div
              role="alert"
              className="rounded-md bg-error-container px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm text-error font-body text-body-sm"
            >
              <span>{loaded.error}</span>
              <Button variant="secondary" size="compact" onClick={retryLoad} className="shrink-0">
                다시 시도
              </Button>
            </div>
          ) : !area ? (
            <EmptyCard>
              {year}학년도 {grade}학년에 등록된 인증 영역이 없습니다.
              {readOnly
                ? ""
                : " 영역을 추가하거나, 학년도 만들기·복제에서 다른 해의 기준을 가져오세요."}
            </EmptyCard>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <h2 className="font-title text-title-md lg:text-title-lg text-on-surface">
                  {area.name} · 세부 평가 항목
                  {area.ratio != null ? (
                    <span className="ml-2 font-label text-label-md text-on-surface-variant tabular-nums">
                      비율 {area.ratio}%
                    </span>
                  ) : null}
                </h2>
                <div className="flex flex-wrap items-center gap-gutter-md">
                  <label className="inline-flex items-center gap-gutter-xs min-h-10 font-body text-body-sm text-on-surface-variant cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeInactive}
                      onChange={(event) => setIncludeInactive(event.target.checked)}
                      className="rounded-xs border-outline-variant text-primary focus:ring-primary"
                    />
                    사용 안 하는 항목도 보기
                  </label>
                  {readOnly ? null : (
                    <Button
                      variant="primary"
                      size="compact"
                      label="md"
                      onClick={() => openItem(area)}
                      className="gap-gutter-xs"
                    >
                      <Icon name="add" className="text-[16px]" />
                      항목 추가
                    </Button>
                  )}
                </div>
              </div>

              {area.name.replace(/\s+/g, "") === "인성/직업의식" ? (
                <div
                  role="note"
                  className="rounded-md bg-surface-container-low border border-outline-variant/40 px-gutter-md py-gutter-sm flex items-start gap-gutter-sm font-body text-body-sm text-on-surface-variant"
                >
                  <Icon name="info" className="text-[18px] text-primary shrink-0 mt-0.5" />
                  <span>
                    출결 점수는 등록한 출결 기록과 위쪽 &lsquo;봉사시간 기준&rsquo;의 입학년도별 배점으로
                    자동 계산되므로 세부 평가 항목에 출결을 별도로 입력하지 않아도 됩니다.
                  </span>
                </div>
              ) : null}

              <div className="flex flex-col gap-gutter-sm lg:hidden">
                {area.items.length === 0 ? (
                  <EmptyCard>이 영역에 등록된 평가 항목이 없습니다.</EmptyCard>
                ) : (
                  area.items.map((item) => (
                    <ListCard
                      key={item.item_id}
                      dense
                      title={item.name}
                      caption={`${toScoringTypeLabel(item.scoring_type)} · 상한 ${item.max_score}점 · ${summarizeItemScoring(item)}`}
                      trailing={
                        <Badge tone={item.is_active ? "success" : "neutral"} size="sm">
                          {item.is_active ? "사용" : "사용 안 함"}
                        </Badge>
                      }
                      onSelect={() => openItem(area, item)}
                    />
                  ))
                )}
              </div>

              <div className="overflow-x-auto max-lg:hidden">
                {!readOnly && area.items.some((item) => selectedItemIds.includes(item.item_id)) ? (
                  <div className="flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-xs bg-surface-container-low border-b border-outline-variant/40">
                    <span className="font-label text-label-md text-on-surface tabular-nums">
                      {area.items.filter((item) => selectedItemIds.includes(item.item_id)).length}개
                      선택됨
                    </span>
                    <div className="flex items-center gap-gutter-xs">
                      <Button
                        variant="text"
                        size="compact"
                        onClick={() => setSelectedItemIds([])}
                      >
                        선택 해제
                      </Button>
                      <Button
                        variant="dangerText"
                        size="compact"
                        onClick={() => handleBulkDeleteItems(area.items)}
                        className="gap-1"
                      >
                        <Icon name="delete" className="text-[16px]" />
                        선택 항목 삭제
                      </Button>
                    </div>
                  </div>
                ) : null}
                <table className="w-full border-collapse text-left">
                  <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                    <tr>
                      {!readOnly ? (
                        <th scope="col" className={cn(headClass, "w-10 text-center")}>
                          <input
                            type="checkbox"
                            aria-label="전체 항목 선택"
                            checked={
                              area.items.length > 0 &&
                              area.items.every((item) => selectedItemIds.includes(item.item_id))
                            }
                            onChange={(event) =>
                              setSelectedItemIds(
                                event.target.checked ? area.items.map((item) => item.item_id) : [],
                              )
                            }
                            className="rounded-xs border-outline-variant text-primary focus:ring-primary"
                          />
                        </th>
                      ) : null}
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
                        사용
                      </th>
                      <th scope="col" className={cn(headClass, "text-right")}>
                        <span className="sr-only">{readOnly ? "보기" : "수정/삭제"}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/30">
                    {area.items.length === 0 ? (
                      <EmptyRow colSpan={readOnly ? 6 : 7}>
                        이 영역에 등록된 평가 항목이 없습니다.
                      </EmptyRow>
                    ) : (
                      area.items.map((item) => {
                        const textClass = item.is_active
                          ? "text-on-surface"
                          : "text-on-surface-variant";
                        return (
                          <tr key={item.item_id}>
                            {!readOnly ? (
                              <td className={cn(cellClass, "text-center")}>
                                <input
                                  type="checkbox"
                                  aria-label={`${item.name} 선택`}
                                  checked={selectedItemIds.includes(item.item_id)}
                                  onChange={(event) =>
                                    setSelectedItemIds((prev) =>
                                      event.target.checked
                                        ? [...prev, item.item_id]
                                        : prev.filter((id) => id !== item.item_id),
                                    )
                                  }
                                  className="rounded-xs border-outline-variant text-primary focus:ring-primary"
                                />
                              </td>
                            ) : null}
                            <td className={cn(cellClass, "font-title text-title-md", textClass)}>
                              {item.name}
                            </td>
                            <td className={cn(cellClass, "whitespace-nowrap")}>
                              <span
                                className={cn(
                                  "inline-flex items-center px-1.5 py-0.5 rounded-sm bg-surface-container font-label text-label-md",
                                  textClass,
                                )}
                              >
                                {toScoringTypeLabel(item.scoring_type)}
                              </span>
                            </td>
                            <td
                              className={cn(
                                cellClass,
                                "font-body text-body-sm text-on-surface-variant tabular-nums",
                              )}
                            >
                              {summarizeItemScoring(item)}
                            </td>
                            <td
                              className={cn(
                                cellClass,
                                "text-right font-body text-body-md tabular-nums whitespace-nowrap",
                                textClass,
                              )}
                            >
                              {item.max_score}점
                            </td>
                            <td className={cn(cellClass, "text-center")}>
                              <Switch
                                aria-label={`${item.name} 사용`}
                                checked={item.is_active}
                                disabled={readOnly || togglingItemId !== null}
                                onCheckedChange={(enabled) => void toggleItemActive(item, enabled)}
                              />
                            </td>
                            <td className={cn(cellClass, "text-right whitespace-nowrap")}>
                              <div className="inline-flex items-center gap-1">
                                <Button
                                  variant="text"
                                  size="sm"
                                  label="md"
                                  aria-label={`${readOnly ? "보기" : "수정"}, ${item.name}`}
                                  onClick={() => openItem(area, item)}
                                >
                                  {readOnly ? "보기" : "수정"}
                                </Button>
                                {!readOnly ? (
                                  <Button
                                    variant="dangerText"
                                    size="sm"
                                    label="md"
                                    aria-label={`삭제, ${item.name}`}
                                    onClick={() => handleDeleteItem(item)}
                                  >
                                    삭제
                                  </Button>
                                ) : null}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="pt-gutter-sm border-t border-outline-variant/40 flex flex-wrap items-center justify-between gap-gutter-sm">
                <p className="font-body text-body-sm text-on-surface-variant tabular-nums text-pretty">
                  등급 급간:{" "}
                  {loaded.thresholds === null
                    ? "불러오지 못했습니다."
                    : areaThreshold
                      ? describeGradeBands(area.max_score, areaThreshold)
                      : "이 영역은 아직 정하지 않았습니다."}
                </p>
                {loaded.thresholds === null ? (
                  <Button variant="secondary" size="compact" label="md" onClick={retryLoad}>
                    다시 시도
                  </Button>
                ) : readOnly ? null : (
                  <Button
                    variant="text"
                    size="compact"
                    label="md"
                    onClick={() =>
                      open("grade-bands", { data: { year, grade, onSaved: loadTree } })
                    }
                  >
                    등급 급간 설정
                  </Button>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </>
  );
}

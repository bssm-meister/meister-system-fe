"use client";

import { useState } from "react";
import { DialogButton } from "@/components/dialogs/dialog-button";
import { usePanelScroll } from "@/components/shell/use-panel-scroll";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ListCard } from "@/components/ui/list-card";
import { Switch } from "@/components/ui/switch";
import { SelectableRow } from "@/components/ui/table-rows";
import { cn } from "@/lib/cn";
import { describeGradeBands, initialAreas, type CriteriaItem } from "./areas";
import { ItemForm } from "./item-form";

const years = ["2026", "2025", "2024"];
const headClass =
  "px-gutter-sm py-gutter-sm font-label text-label-md text-on-surface-variant whitespace-nowrap";
const cellClass = "px-gutter-sm py-gutter-sm whitespace-nowrap";

export function CriteriaWorkspace() {
  const [areas, setAreas] = useState(initialAreas);
  const [year, setYear] = useState(years[0]);
  const [grade, setGrade] = useState("2");
  const [areaName, setAreaName] = useState("전문기술역량");
  const [itemName, setItemName] = useState("국가기술자격");
  const { panelRef, scrollToPanel } = usePanelScroll();
  const area = areas.find(({ name }) => name === areaName) ?? areas[0];
  const selectedItem = area.items.find(({ name }) => name === itemName) ?? area.items[0];

  function selectArea(name: string) {
    setAreaName(name);
    setItemName(areas.find((candidate) => candidate.name === name)?.items[0].name ?? "");
  }

  function updateItem(name: string, changes: Partial<CriteriaItem>) {
    setAreas(
      areas.map((candidate) =>
        candidate === area
          ? {
              ...area,
              items: area.items.map((item) =>
                item.name === name ? { ...item, ...changes } : item,
              ),
            }
          : candidate,
      ),
    );
  }

  const gradeOptions = ["1", "2", "3"].map((value) => (
    <option key={value} value={value}>
      {value}학년
    </option>
  ));

  return (
    <>
      <div className="flex flex-wrap items-center gap-gutter-sm max-lg:justify-between">
        {years.map((value) =>
          value === year ? (
            <div
              key={value}
              className="inline-flex items-center gap-gutter-xs px-gutter-sm lg:px-gutter-md py-1 rounded-sm lg:rounded-md bg-surface-container-lowest max-lg:border border-outline-variant/60"
            >
              <span className="font-label lg:font-title text-label-lg lg:text-title-md text-on-surface tabular-nums">
                {value} 학년도
              </span>
              {value === years[0] ? (
                <Badge
                  tone="success"
                  className="py-0.5! max-lg:px-1.5 max-lg:text-label-sm max-lg:leading-4"
                >
                  활성
                </Badge>
              ) : (
                <Badge tone="neutral" className="py-0.5!">
                  지난 기준
                </Badge>
              )}
            </div>
          ) : (
            <button
              key={value}
              type="button"
              onClick={() => setYear(value)}
              className="max-lg:hidden px-gutter-sm py-gutter-xs rounded-md text-on-surface-variant hover:bg-surface-container font-label text-label-md tabular-nums transition-colors duration-state-change"
            >
              {value}학년도
            </button>
          ),
        )}
        <select
          aria-label="대상 학년 선택"
          value={grade}
          onChange={(event) => setGrade(event.target.value)}
          className="lg:hidden min-h-9 pl-gutter-sm pr-8 py-gutter-xs rounded-sm border border-outline-variant bg-surface-container-lowest font-label text-label-md text-on-surface focus:outline-hidden focus:ring-2 focus:ring-primary/40"
        >
          {gradeOptions}
        </select>
      </div>
      <div className="flex max-lg:flex-col items-stretch lg:items-start gap-gutter-md">
        <section
          aria-label="인증 영역 목록"
          className="lg:w-[196px] xl:w-[220px] shrink-0 lg:bg-surface-container-lowest rounded-lg lg:p-gutter-md flex flex-col gap-gutter-sm"
        >
          <select
            aria-label="대상 학년 선택"
            value={grade}
            onChange={(event) => setGrade(event.target.value)}
            className="max-lg:hidden w-full min-h-9 pl-gutter-sm pr-gutter-lg py-gutter-xs rounded-md border border-outline-variant/50 bg-surface-container-low font-label text-label-md text-on-surface focus:outline-hidden focus:ring-2 focus:ring-primary/40"
          >
            {gradeOptions}
          </select>
          <ul className="flex lg:flex-col gap-1 max-lg:overflow-x-auto max-lg:pb-1">
            {areas.map(({ name, max }) => {
              const current = name === area.name;
              return (
                <li key={name} className="shrink-0">
                  <button
                    type="button"
                    aria-current={current}
                    onClick={() => selectArea(name)}
                    className={cn(
                      "w-full flex items-center justify-between gap-gutter-xs px-gutter-sm py-gutter-sm rounded-sm lg:rounded-md whitespace-nowrap transition-colors duration-state-change",
                      "max-lg:min-h-9 max-lg:py-0 max-lg:border max-lg:font-label max-lg:text-label-md",
                      current
                        ? "font-title text-title-md bg-primary-soft lg:bg-primary-soft/70 text-primary max-lg:border-primary"
                        : "font-body text-body-md text-on-surface max-lg:bg-surface-container-lowest max-lg:border-outline-variant/60 hover:bg-surface-container-low",
                    )}
                  >
                    {name}
                    <span
                      className={cn(
                        "font-label text-label-md tabular-nums",
                        !current && "lg:text-on-surface-variant",
                      )}
                    >
                      {max}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <DialogButton
            dialog="area-edit"
            className="max-lg:hidden w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-md text-primary hover:bg-primary-soft font-label text-label-md transition-colors duration-state-change"
          >
            <Icon name="add" className="text-[16px]" />
            <span>영역 추가</span>
          </DialogButton>
        </section>
        <section
          aria-label={`${area.name} 세부 평가 항목`}
          className="flex-1 min-w-0 lg:bg-surface-container-lowest rounded-lg lg:p-gutter-md flex flex-col gap-gutter-sm lg:gap-gutter-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md lg:text-title-lg text-on-surface">
              {area.name}·세부 <span className="max-lg:hidden">평가 </span>항목
            </h2>
            <Button
              variant="secondary"
              size="sm"
              label="md"
              dialog="item-edit"
              className="gap-gutter-xs max-lg:min-h-0 max-lg:p-0 max-lg:border-0 max-lg:bg-transparent max-lg:text-primary"
            >
              <Icon name="add" className="text-[16px] text-primary" />
              항목 추가
            </Button>
          </div>
          <div className="flex flex-col gap-gutter-sm lg:hidden">
            {area.items.map((item) => (
              <ListCard
                key={item.name}
                dense
                title={
                  <span className={cn(!item.enabled && "text-on-surface-variant")}>
                    {item.name}
                  </span>
                }
                caption={
                  <span className="tabular-nums">
                    {item.type} · 상한 {item.cap}
                  </span>
                }
                trailing={
                  <Badge tone={item.enabled ? "success" : "neutral"} size="sm">
                    {item.enabled ? "활성" : "비활성"}
                  </Badge>
                }
                selected={item === selectedItem}
                onSelect={() => {
                  setItemName(item.name);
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
                {area.items.map((item) => {
                  const textClass = item.enabled ? "text-on-surface" : "text-on-surface-variant";
                  return (
                    <SelectableRow
                      key={item.name}
                      selected={item === selectedItem}
                      onSelect={() => setItemName(item.name)}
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
                          {item.type}
                        </code>
                      </td>
                      <td
                        className={cn(
                          cellClass,
                          "text-right font-body text-body-md tabular-nums",
                          textClass,
                        )}
                      >
                        {item.cap}
                      </td>
                      <td className={cn(cellClass, "text-center")}>
                        <Switch
                          // 옆 패널에서 바뀐 값을 따라가도록 값이 달라지면 새로 만든다
                          key={String(item.enabled)}
                          aria-label={`${item.name} 활성`}
                          defaultChecked={item.enabled}
                          onCheckedChange={(enabled) => updateItem(item.name, { enabled })}
                        />
                      </td>
                      <td className={cn(cellClass, "text-right")}>
                        <DialogButton
                          dialog="item-edit"
                          className="px-1.5 py-1 rounded-sm text-primary hover:bg-primary-soft font-label text-label-md"
                        >
                          편집
                        </DialogButton>
                      </td>
                    </SelectableRow>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="max-lg:hidden pt-gutter-sm border-t border-outline-variant/40 flex flex-wrap items-center justify-between gap-gutter-sm">
            <p className="font-body text-body-sm text-on-surface-variant tabular-nums text-pretty">
              등급 급간 미리보기 — {describeGradeBands(area.max)}
            </p>
            <DialogButton
              dialog="grade-bands"
              className="px-gutter-sm py-1 rounded-md text-primary hover:bg-primary-soft font-label text-label-md shrink-0 whitespace-nowrap transition-colors duration-state-change"
            >
              급간 설정
            </DialogButton>
          </div>
        </section>
        <aside
          ref={panelRef}
          aria-label="세부 평가 항목 설정"
          className="lg:w-[264px] xl:w-[300px] shrink-0 bg-surface-container-lowest rounded-md lg:rounded-lg max-lg:border border-outline-variant/60 p-gutter-md flex flex-col gap-gutter-md max-lg:scroll-mt-[72px]"
        >
          <div className="flex items-center justify-between gap-gutter-sm max-lg:pb-gutter-xs max-lg:border-b border-outline-variant/40">
            <h2 className="font-title text-title-md lg:text-title-lg text-on-surface">
              {selectedItem.name}
            </h2>
            <span className="px-gutter-sm lg:px-1.5 py-0.5 rounded-sm bg-primary-soft text-primary font-label lg:font-mono text-label-sm lg:text-label-md">
              편집중
            </span>
          </div>
          <ItemForm
            key={`${area.name}/${selectedItem.name}/${selectedItem.enabled}`}
            item={selectedItem}
            onSave={(changes) => updateItem(selectedItem.name, changes)}
          />
        </aside>
      </div>
    </>
  );
}

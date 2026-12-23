"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";
import { formatPoints, kindTextClass, kindTone } from "@/lib/points";
import { students, type Student } from "../students/students";
import { rules, type Rule } from "./records";

const fieldClass =
  "w-full min-h-10 pl-gutter-sm py-gutter-xs rounded-sm lg:rounded-md border border-outline-variant lg:border-outline-variant/50 bg-surface-container-low font-body text-body-md text-on-surface focus:outline-hidden focus:ring-2 focus:ring-primary/40";

type GrantFormProps = {
  onGrant: (targets: Student[], rule: Rule, date: string) => void;
};

/** 학생과 생활규정 항목을 골라 정해진 점수를 준다. */
export function GrantForm({ onGrant }: GrantFormProps) {
  const [targetIds, setTargetIds] = useState(["2107"]);
  const [ruleCode, setRuleCode] = useState(rules[0].code);
  const rule = rules.find(({ code }) => code === ruleCode) ?? rules[0];
  const targets = students.filter(({ id }) => targetIds.includes(id));
  const others = students.filter(({ id }) => !targetIds.includes(id));

  return (
    <form
      aria-label="생활규정 기반 상벌점 부여"
      onSubmit={(event) => {
        event.preventDefault();
        onGrant(targets, rule, String(new FormData(event.currentTarget).get("date")));
      }}
      className="lg:w-[300px] xl:w-[340px] lg:shrink-0 bg-surface-container-lowest rounded-md lg:rounded-lg border border-outline-variant/60 lg:border-0 p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md"
    >
      <h2 className="font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface">
        생활규정 기반 상벌점
      </h2>
      <div className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-md text-on-surface-variant">대상 학생</span>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          {targets.map(({ id, name }) => (
            <Badge key={id} tone="serenity" className="gap-gutter-xs tabular-nums">
              {name} {id}
              <button
                type="button"
                aria-label={`${name} 선택 해제`}
                onClick={() => setTargetIds((ids) => ids.filter((targetId) => targetId !== id))}
                className="inline-flex items-center justify-center opacity-80 hover:opacity-100"
              >
                <Icon name="close" className="text-[14px]" />
              </button>
            </Badge>
          ))}
          {others.length > 0 ? (
            <div className="relative inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-sm lg:rounded-md text-primary hover:bg-primary-soft font-label text-label-md transition-colors duration-state-change has-focus-visible:ring-2 has-focus-visible:ring-primary">
              <Icon name="add" className="text-[16px]" />
              <span aria-hidden="true">학생 추가</span>
              <select
                aria-label="학생 추가"
                value=""
                onChange={(event) => setTargetIds((ids) => [...ids, event.target.value])}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              >
                <option value="" disabled>
                  학생 선택
                </option>
                {others.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name} {id}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
        </div>
      </div>
      <div className="flex flex-col gap-gutter-xs">
        <label htmlFor="rule-select" className="font-label text-label-md text-on-surface-variant">
          생활규정 항목
        </label>
        <select
          id="rule-select"
          className={cn(fieldClass, "pr-gutter-xl")}
          value={ruleCode}
          onChange={(event) => setRuleCode(event.target.value)}
        >
          {rules.map(({ code, label }) => (
            <option key={code} value={code}>
              {label} ({code})
            </option>
          ))}
        </select>
      </div>
      <div className="bg-surface-container-low rounded-sm lg:rounded-md p-gutter-sm lg:p-gutter-md flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm">
          <Badge tone={kindTone[rule.kind]}>{rule.kind}</Badge>
          <span
            className={cn(
              "font-headline text-headline-md lg:text-headline-lg tabular-nums",
              kindTextClass[rule.kind],
            )}
          >
            {formatPoints(rule.kind, rule.points)}
          </span>
        </div>
        <span className="font-label text-label-md text-on-surface-variant">규정 고정 점수</span>
      </div>
      <div className="flex flex-col gap-gutter-xs">
        <label htmlFor="occurred-date" className="font-label text-label-md text-on-surface-variant">
          발생일 (필수)
        </label>
        <div className="relative">
          <input
            id="occurred-date"
            name="date"
            type="text"
            required
            pattern="[0-9]{4}\.[0-9]{2}\.[0-9]{2}"
            title="2026.11.25처럼 입력하세요"
            defaultValue="2026.11.25"
            className={cn(fieldClass, "pr-9 tabular-nums")}
          />
          <Icon
            name="calendar_today"
            className="text-[18px] text-on-surface-variant absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
          />
        </div>
      </div>
      <Button
        type="submit"
        variant="primary"
        size="md"
        disabled={targets.length === 0}
        className="w-full max-lg:rounded-sm"
      >
        상벌점 부여
      </Button>
    </form>
  );
}

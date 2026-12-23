"use client";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/cn";
import { useState } from "react";
import { scoringTypes, type CriteriaItem, type ScoringType } from "./areas";

const controlClass =
  "w-full min-h-10 lg:min-h-9 pl-gutter-sm py-gutter-xs rounded-sm lg:rounded-md border border-outline-variant lg:border-outline-variant/50 bg-surface-container-low text-on-surface focus:outline-hidden focus:ring-2 focus:ring-primary/40";

type ItemFormProps = {
  item: CriteriaItem;
  onSave: (changes: Partial<CriteriaItem>) => void;
};

/** 모바일에서는 자주 고치는 점수·상한·비율만 보인다. */
export function ItemForm({ item, onSave }: ItemFormProps) {
  const [enabled, setEnabled] = useState(item.enabled);
  // 되돌리면 입력칸과 스위치를 저장된 값으로 새로 그린다
  const [resetCount, setResetCount] = useState(0);

  return (
    <form
      key={resetCount}
      className="contents"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        onSave({
          type: form.get("type") as ScoringType,
          baseScore: Number(form.get("baseScore")),
          ratios: String(form.get("ratios")),
          cap: Number(form.get("cap")),
          maxCount: Number(form.get("maxCount")),
          enabled,
        });
      }}
    >
      <div className="grid grid-cols-2 gap-gutter-md lg:gap-gutter-sm">
        <Field id="scoring-type" label="배점 유형" className="col-span-2 max-lg:hidden">
          <select
            id="scoring-type"
            name="type"
            defaultValue={item.type}
            className={cn(controlClass, "pr-gutter-lg font-mono text-label-md")}
          >
            {scoringTypes.map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
        </Field>
        <Field id="base-score" label="1건 기준 점수" className="lg:col-span-2">
          <NumberInput id="base-score" name="baseScore" defaultValue={item.baseScore} />
        </Field>
        <Field
          id="decay-ratios"
          label="회차별 반영 비율 (%)"
          className="col-span-2 max-lg:order-last"
        >
          <input
            id="decay-ratios"
            name="ratios"
            type="text"
            defaultValue={item.ratios}
            className={cn(controlClass, "pr-gutter-sm font-body text-body-md tabular-nums")}
          />
        </Field>
        <Field id="item-cap" label="항목 상한">
          <NumberInput id="item-cap" name="cap" defaultValue={item.cap} />
        </Field>
        <Field id="max-count" label="최대 인정 건수" className="max-lg:hidden">
          <NumberInput id="max-count" name="maxCount" defaultValue={item.maxCount} />
        </Field>
        <div className="col-span-2 pt-gutter-xs flex items-center justify-between max-lg:hidden">
          <span className="font-label text-label-lg text-on-surface">활성</span>
          <Switch
            aria-label="항목 활성 상태"
            defaultChecked={item.enabled}
            onCheckedChange={setEnabled}
          />
        </div>
      </div>
      <div className="lg:pt-gutter-sm lg:border-t border-outline-variant/40 grid grid-cols-2 gap-gutter-sm">
        <Button
          variant="secondary"
          size="compact"
          className="max-lg:rounded-sm"
          onClick={() => {
            setEnabled(item.enabled);
            setResetCount(resetCount + 1);
          }}
        >
          되돌리기
        </Button>
        <Button type="submit" size="compact" className="max-lg:rounded-sm">
          저장
        </Button>
      </div>
    </form>
  );
}

function Field({
  id,
  label,
  className,
  children,
}: {
  id: string;
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <label htmlFor={id} className="font-label text-label-md text-on-surface-variant">
        {label}
      </label>
      {children}
    </div>
  );
}

function NumberInput(props: React.ComponentProps<"input">) {
  return (
    <input
      type="text"
      inputMode="numeric"
      pattern="[0-9]+"
      title="숫자만 입력하세요"
      required
      className={cn(controlClass, "pr-gutter-sm font-body text-body-md tabular-nums")}
      {...props}
    />
  );
}

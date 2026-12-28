"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { apiPatch, parseNormalizedNumber } from "@/lib/api";
import { cn } from "@/lib/cn";
import {
  SCORING_TYPE_LABELS,
  buildRuleConfigFromDraft,
  createRuleConfigDraft,
  validateRuleConfigDraft,
  type CriteriaItemModel,
  type RuleConfigDraft,
  type ScoringTypeCode,
} from "./areas";
import { RuleConfigEditor } from "./rule-config-editor";

const controlClass =
  "w-full min-h-10 lg:min-h-9 pl-gutter-sm py-gutter-xs rounded-sm lg:rounded-md border border-outline-variant lg:border-outline-variant/50 bg-surface-container-low text-on-surface focus:outline-hidden focus:ring-2 focus:ring-primary/40";

const SCORING_CODES = [1, 2, 3, 4, 5, 6, 7, 8] as const;

type ItemFormProps = {
  item: CriteriaItemModel;
  onSaved: () => void | Promise<void>;
  onDeactivate: () => void | Promise<void>;
};

export function ItemForm({ item, onSaved, onDeactivate }: ItemFormProps) {
  const [name, setName] = useState(item.name);
  const [scoringType, setScoringType] = useState<ScoringTypeCode>(item.scoring_type);
  const [maxScore, setMaxScore] = useState(String(item.max_score));
  const [targetGrade, setTargetGrade] = useState<number>(item.target_grade ?? 0);
  const [draft, setDraft] = useState<RuleConfigDraft>(() =>
    createRuleConfigDraft(item.rule_config, item.max_score),
  );
  const [isActive, setIsActive] = useState(item.is_active);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setName(item.name);
    setScoringType(item.scoring_type);
    setMaxScore(String(item.max_score));
    setTargetGrade(item.target_grade ?? 0);
    setDraft(createRuleConfigDraft(item.rule_config, item.max_score));
    setIsActive(item.is_active);
    setError(null);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("항목명을 입력하세요.");
      return;
    }
    const parsedMax = parseNormalizedNumber(maxScore);
    if (parsedMax === null || parsedMax < 0 || parsedMax > 999.99) {
      setError("상한 점수는 0 ~ 999.99 범위여야 합니다.");
      return;
    }

    const draftError = validateRuleConfigDraft(scoringType, draft);
    if (draftError) {
      setError(draftError);
      return;
    }

    const ruleConfig = buildRuleConfigFromDraft(scoringType, draft, parsedMax);

    setIsSubmitting(true);
    setError(null);
    try {
      await apiPatch(`/criteria/items/${item.item_id}`, {
        name: trimmedName,
        max_score: parsedMax,
        scoring_type: scoringType,
        rule_config: ruleConfig,
        is_active: isActive,
      });
      await onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "항목 저장 중 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form aria-busy={isSubmitting} className="flex flex-col gap-gutter-md" onSubmit={handleSubmit}>
      {error ? (
        <div
          role="alert"
          className="rounded-md bg-error-container text-error p-gutter-sm font-body text-body-sm"
        >
          {error}
        </div>
      ) : null}
      <fieldset disabled={isSubmitting} className="contents">
        <div className="grid grid-cols-2 gap-gutter-sm">
          <Field id="item-name" label="항목명" className="col-span-2">
            <input
              id="item-name"
              type="text"
              required
              maxLength={100}
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={cn(controlClass, "pr-gutter-sm font-body text-body-md")}
            />
          </Field>
          <Field id="scoring-type" label="배점 유형" className="col-span-2">
            <select
              id="scoring-type"
              value={scoringType}
              onChange={(event) => setScoringType(Number(event.target.value) as ScoringTypeCode)}
              className={cn(controlClass, "pr-gutter-lg font-body text-body-sm")}
            >
              {SCORING_CODES.map((code) => (
                <option key={code} value={code}>
                  {code} · {SCORING_TYPE_LABELS[code]}
                </option>
              ))}
            </select>
          </Field>
          <Field id="item-cap" label="항목 상한">
            <input
              id="item-cap"
              type="number"
              min={0}
              max={999.99}
              step="0.01"
              required
              value={maxScore}
              onChange={(event) => setMaxScore(event.target.value)}
              className={cn(controlClass, "pr-gutter-sm font-body text-body-md tabular-nums")}
            />
          </Field>
          <Field id="target-grade" label="대상 학년">
            <select
              id="target-grade"
              value={targetGrade}
              disabled
              onChange={(event) => setTargetGrade(Number(event.target.value))}
              className={cn(controlClass, "pr-gutter-sm font-body text-body-sm opacity-70")}
            >
              <option value={0}>전체 (0)</option>
              <option value={1}>1학년 (1)</option>
              <option value={2}>2학년 (2)</option>
              <option value={3}>3학년 (3)</option>
            </select>
          </Field>
          <div className="col-span-2">
            <RuleConfigEditor
              scoringType={scoringType}
              draft={draft}
              onChange={setDraft}
              compact
            />
          </div>
          <div className="col-span-2 pt-gutter-xs flex items-center justify-between">
            <span className="font-label text-label-lg text-on-surface">활성</span>
            <Switch
              key={String(isActive)}
              aria-label="항목 활성 상태"
              defaultChecked={isActive}
              onCheckedChange={setIsActive}
            />
          </div>
        </div>
        <div className="lg:pt-gutter-sm lg:border-t border-outline-variant/40 grid grid-cols-2 gap-gutter-sm">
          <Button variant="secondary" size="compact" type="button" onClick={reset}>
            되돌리기
          </Button>
          <Button type="submit" size="compact">
            {isSubmitting ? "저장 중..." : "저장"}
          </Button>
        </div>
        <button
          type="button"
          onClick={() => void onDeactivate()}
          className="font-label text-label-md text-error hover:underline text-center"
        >
          이 항목 비활성화
        </button>
      </fieldset>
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

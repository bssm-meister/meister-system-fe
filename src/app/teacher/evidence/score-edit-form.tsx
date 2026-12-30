"use client";

import { useEffect, useId, useRef, useState } from "react";
import { getFixedScoreValue, getLookupTableOptions } from "@/app/admin/criteria/areas";
import { Button } from "@/components/ui/button";
import {
  ApiError,
  isOptimisticLockConflict,
  parseNormalizedNumber,
  submissionsApi,
} from "@/lib/api";
import type { SubmissionDetailView } from "@/lib/api/endpoints/submissions";
import { notifyDataChanged } from "@/lib/data-events";
import { Field, fieldClass, FormError } from "../form-parts";
import { checkScore, SCORE_LIMIT, type CriteriaItemScoreMeta } from "./scores";

type ScoreEditFormProps = {
  detail: SubmissionDetailView;
  maxScore: number | null;
  itemMeta: CriteriaItemScoreMeta | null;
  onBusyChange?: (busy: boolean) => void;
  onCancel: () => void;
  onSaved: (score: number) => void;
  /** 그 사이 다른 곳에서 바뀌어 저장하지 못했을 때. 최신 내용을 다시 불러와야 한다. */
  onConflict: (message: string) => void;
};

/** 인정된 점수를 고치는 폼. 증빙 심사와 학생 상세가 함께 써서 점수 제한이 서로 다르지 않게 한다. */
export function ScoreEditForm({
  detail,
  maxScore,
  itemMeta,
  onBusyChange,
  onCancel,
  onSaved,
  onConflict,
}: ScoreEditFormProps) {
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [score, setScore] = useState(() =>
    detail.granted_score != null ? String(detail.granted_score) : "",
  );
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isFixedItem = itemMeta?.scoringType === 1;
  const fixedScore = isFixedItem ? getFixedScoreValue(itemMeta?.ruleConfig, maxScore) : null;
  const fixedScoreStr = fixedScore !== null ? String(fixedScore) : "";
  const lookupOptions =
    itemMeta?.scoringType === 3 ? getLookupTableOptions(itemMeta?.ruleConfig) : [];
  const isLookupDropdown = itemMeta?.scoringType === 3 && lookupOptions.length > 0;
  const effectiveScore = isFixedItem && fixedScoreStr ? fixedScoreStr : score;

  // 화면 끝에서 열려도 폼 전체가 보이게 하고 첫 입력칸으로 초점을 옮긴다.
  useEffect(() => {
    const form = formRef.current;
    form?.scrollIntoView({ block: "nearest" });
    form
      ?.querySelector<HTMLElement>("input:enabled, select:enabled, textarea:enabled")
      ?.focus({ preventScroll: true });
  }, []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    const trimmed = reason.trim();
    const problem =
      checkScore(effectiveScore, maxScore) ?? (trimmed ? null : "정정 사유를 입력해 주세요.");
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    onBusyChange?.(true);
    setError(null);
    try {
      const value = parseNormalizedNumber(effectiveScore);
      await submissionsApi.updateScore(detail.submission_id, {
        score: value,
        reason: trimmed,
        version: detail.version,
      });
      notifyDataChanged("submissions");
      onSaved(value);
    } catch (err) {
      if (isOptimisticLockConflict(err)) {
        onConflict(
          `${(err as ApiError).message} 최신 내용을 다시 불러왔으니 확인한 뒤 다시 시도해 주세요.`,
        );
      } else {
        setError(err instanceof ApiError ? err.message : "점수를 정정하지 못했습니다.");
      }
    } finally {
      setBusy(false);
      onBusyChange?.(false);
    }
  }

  return (
    <form
      ref={formRef}
      aria-busy={busy}
      onSubmit={(event) => void handleSubmit(event)}
      // 여백은 모바일 상단바와 하단 탭에 가리지 않을 만큼이다.
      className="flex flex-col gap-gutter-sm scroll-my-gutter-md max-lg:scroll-mt-20 max-lg:scroll-mb-24"
    >
      {error ? <FormError message={error} /> : null}
      <fieldset disabled={busy} className="contents">
        <Field
          label={
            isFixedItem
              ? "새 인정 점수 (고정 배점)"
              : isLookupDropdown
                ? "새 인정 점수 (급간 선택)"
                : maxScore === null
                  ? "새 인정 점수 (필수)"
                  : `새 인정 점수 (필수, 최대 ${maxScore}점)`
          }
          htmlFor={`${id}-score`}
        >
          {isFixedItem ? (
            <input
              id={`${id}-score`}
              type="number"
              disabled
              value={effectiveScore}
              className={`${fieldClass} disabled:opacity-75`}
            />
          ) : isLookupDropdown ? (
            <select
              id={`${id}-score`}
              required
              value={score}
              onChange={(event) => setScore(event.target.value)}
              className={fieldClass}
            >
              <option value="">급간·등급 선택</option>
              {lookupOptions.map((opt) => (
                <option key={opt.value} value={String(opt.score)}>
                  {opt.displayText}
                </option>
              ))}
            </select>
          ) : (
            <input
              id={`${id}-score`}
              type="number"
              inputMode="decimal"
              min={0}
              max={maxScore ?? SCORE_LIMIT}
              step="0.01"
              required
              value={score}
              onChange={(event) => setScore(event.target.value)}
              className={fieldClass}
            />
          )}
        </Field>
        {maxScore === null && !isFixedItem && !isLookupDropdown ? (
          <p className="font-body text-body-sm text-on-surface-variant text-pretty">
            이 항목의 만점을 확인하지 못했습니다. 인증 기준에 맞는 점수인지 확인해 주세요.
          </p>
        ) : null}
        <Field label="정정 사유 (필수)" htmlFor={`${id}-reason`}>
          <textarea
            id={`${id}-reason`}
            rows={2}
            required
            maxLength={5000}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="점수를 정정하는 이유를 적어 주세요."
            className={fieldClass}
          />
        </Field>
        <div className="flex items-center gap-gutter-xs">
          <Button type="submit" size="compact" className="flex-1">
            {busy ? "저장 중..." : "정정 저장"}
          </Button>
          <Button variant="secondary" size="compact" onClick={onCancel}>
            취소
          </Button>
        </div>
      </fieldset>
    </form>
  );
}

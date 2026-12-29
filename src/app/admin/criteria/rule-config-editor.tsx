"use client";

import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";
import {
  SCORING_TYPE_DESCRIPTIONS,
  type LookupRowDraft,
  type PercentileRowDraft,
  type RubricRowDraft,
  type RuleConfigDraft,
  type ScoringTypeCode,
  type WeightRowDraft,
} from "./areas";

type RuleConfigEditorProps = {
  scoringType: ScoringTypeCode;
  draft: RuleConfigDraft;
  onChange: (next: RuleConfigDraft) => void;
};

const inputBase =
  "w-full min-w-0 min-h-10 px-gutter-sm py-1.5 rounded-sm border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 tabular-nums";

const labelClass = "font-label text-label-md text-on-surface-variant";

const addRowClass =
  "inline-flex items-center gap-0.5 min-h-10 px-gutter-xs font-label text-label-md text-primary hover:underline";

const removeRowClass =
  "inline-flex items-center justify-center w-10 h-10 shrink-0 rounded-sm text-on-surface-variant hover:text-error disabled:opacity-30";

export function RuleConfigEditor({ scoringType, draft, onChange }: RuleConfigEditorProps) {
  function patch(partial: Partial<RuleConfigDraft>) {
    onChange({ ...draft, ...partial });
  }

  return (
    <div className="flex flex-col gap-gutter-sm rounded-md bg-surface-container-low/60 border border-outline-variant/40 p-gutter-md">
      <p className="font-body text-body-sm text-on-surface-variant text-pretty">
        {SCORING_TYPE_DESCRIPTIONS[scoringType]}
      </p>

      {scoringType === 1 ? (
        <div className="grid md:grid-cols-2 gap-gutter-sm">
          <div className="flex flex-col gap-1">
            <label htmlFor="rc-fixed-score" className={labelClass}>
              고정 부여 점수
            </label>
            <input
              id="rc-fixed-score"
              type="number"
              min={0}
              step="0.01"
              value={draft.fixedScore}
              onChange={(e) => patch({ fixedScore: e.target.value })}
              placeholder="예: 20"
              className={inputBase}
            />
          </div>
        </div>
      ) : null}

      {scoringType === 2 ? (
        <div className="flex flex-col gap-gutter-sm">
          <div className="flex flex-col gap-1">
            <label htmlFor="rc-decay-base" className={labelClass}>
              기본 점수 (선택)
            </label>
            <input
              id="rc-decay-base"
              type="number"
              min={0}
              step="0.01"
              value={draft.decayBaseScore}
              onChange={(e) => patch({ decayBaseScore: e.target.value })}
              placeholder="비우면 제출 점수 기준"
              className={inputBase}
            />
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className={labelClass}>회차별 반영 비율 (%)</span>
              <button
                type="button"
                onClick={() => patch({ decayRatesPct: [...draft.decayRatesPct, "25"] })}
                className={addRowClass}
              >
                <Icon name="add" className="text-[14px]" />
                회차 추가
              </button>
            </div>
            <div className="flex flex-col gap-1.5">
              {draft.decayRatesPct.map((rate, idx) => (
                <div key={idx} className="flex items-center gap-gutter-xs">
                  <span className="w-12 shrink-0 font-label text-label-sm text-on-surface-variant">
                    {idx + 1}회차
                  </span>
                  <input
                    type="number"
                    aria-label={`${idx + 1}회차 반영 비율 (%)`}
                    min={0}
                    max={100}
                    step="0.1"
                    value={rate}
                    onChange={(e) =>
                      patch({
                        decayRatesPct: draft.decayRatesPct.map((v, i) =>
                          i === idx ? e.target.value : v,
                        ),
                      })
                    }
                    className={cn(inputBase, "text-right")}
                  />
                  <button
                    type="button"
                    aria-label={`${idx + 1}회차 삭제`}
                    disabled={draft.decayRatesPct.length <= 1}
                    onClick={() =>
                      patch({
                        decayRatesPct: draft.decayRatesPct.filter((_, i) => i !== idx),
                      })
                    }
                    className={removeRowClass}
                  >
                    <Icon name="delete" className="text-[16px]" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {scoringType === 3 ? (
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <span className={labelClass}>점수 환산 구간표</span>
            <button
              type="button"
              onClick={() =>
                patch({
                  lookupRows: [...draft.lookupRows, { label: "", min: "", max: "", score: "0" }],
                })
              }
              className={addRowClass}
            >
              <Icon name="add" className="text-[14px]" />
              구간 추가
            </button>
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="grid grid-cols-[1fr_1fr_1fr_auto] md:grid-cols-[1.2fr_0.9fr_0.9fr_0.9fr_auto] gap-1 px-0.5 font-label text-label-sm text-on-surface-variant">
              <span className="max-md:hidden">등급·구간명(선택)</span>
              <span className="text-right">최소(선택)</span>
              <span className="text-right">최대(선택)</span>
              <span className="text-right">배점</span>
              <span className="w-10" aria-hidden="true" />
            </div>
            {draft.lookupRows.map((row: LookupRowDraft, idx) => (
              <div
                key={idx}
                className="grid grid-cols-[1fr_1fr_1fr_auto] md:grid-cols-[1.2fr_0.9fr_0.9fr_0.9fr_auto] gap-1 items-center"
              >
                <input
                  type="text"
                  aria-label={`구간 ${idx + 1} 이름`}
                  value={row.label}
                  onChange={(e) =>
                    patch({
                      lookupRows: draft.lookupRows.map((r, i) =>
                        i === idx ? { ...r, label: e.target.value } : r,
                      ),
                    })
                  }
                  placeholder="등급·구간명 (예: 대상)"
                  className={cn(inputBase, "max-md:col-span-full")}
                />
                <input
                  type="number"
                  aria-label={`구간 ${idx + 1} 최소값`}
                  step="0.01"
                  value={row.min}
                  onChange={(e) =>
                    patch({
                      lookupRows: draft.lookupRows.map((r, i) =>
                        i === idx ? { ...r, min: e.target.value } : r,
                      ),
                    })
                  }
                  placeholder="최소"
                  className={cn(inputBase, "text-right")}
                />
                <input
                  type="number"
                  aria-label={`구간 ${idx + 1} 최대값`}
                  step="0.01"
                  value={row.max}
                  onChange={(e) =>
                    patch({
                      lookupRows: draft.lookupRows.map((r, i) =>
                        i === idx ? { ...r, max: e.target.value } : r,
                      ),
                    })
                  }
                  placeholder="최대"
                  className={cn(inputBase, "text-right")}
                />
                <input
                  type="number"
                  aria-label={`구간 ${idx + 1} 배점`}
                  min={0}
                  step="0.01"
                  value={row.score}
                  onChange={(e) =>
                    patch({
                      lookupRows: draft.lookupRows.map((r, i) =>
                        i === idx ? { ...r, score: e.target.value } : r,
                      ),
                    })
                  }
                  placeholder="배점"
                  className={cn(inputBase, "text-right")}
                />
                <button
                  type="button"
                  aria-label={`구간 ${idx + 1} 삭제`}
                  onClick={() =>
                    patch({ lookupRows: draft.lookupRows.filter((_, i) => i !== idx) })
                  }
                  className={removeRowClass}
                >
                  <Icon name="delete" className="text-[16px]" />
                </button>
              </div>
            ))}
          </div>
          <span className="font-label text-label-sm text-on-surface-variant">
            등급·구간명과 배점만 입력해도 저장됩니다. 최소·최대값을 입력하면 해당 범위로 자동 환산하며, 비워 둔 쪽은 제한이 없습니다.
          </span>
        </div>
      ) : null}

      {scoringType === 4 ? (
        <div className="flex flex-col gap-1">
          <label htmlFor="rc-hourly-unit" className={labelClass}>
            시간당 배점 (점/시간)
          </label>
          <input
            id="rc-hourly-unit"
            type="number"
            min={0}
            step="0.01"
            value={draft.hourlyUnitScore}
            onChange={(e) => patch({ hourlyUnitScore: e.target.value })}
            placeholder="예: 2"
            className={inputBase}
          />
          <span className="font-label text-label-sm text-on-surface-variant">
            누적 시간 × 시간당 배점으로 계산하며, 상한 점수를 초과하면 상한으로 제한됩니다.
          </span>
        </div>
      ) : null}

      {scoringType === 5 ? (
        <div className="flex flex-col gap-gutter-sm">
          <div className="flex items-center gap-gutter-md" role="radiogroup" aria-label="건수 계산 방식">
            <label className="inline-flex items-center gap-1.5 cursor-pointer font-label text-label-md text-on-surface">
              <input
                type="radio"
                name="rc-count-mode"
                checked={draft.countMode === "add"}
                onChange={() => patch({ countMode: "add" })}
                className="text-primary focus:ring-primary"
              />
              가산형
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer font-label text-label-md text-on-surface">
              <input
                type="radio"
                name="rc-count-mode"
                checked={draft.countMode === "penalty"}
                onChange={() => patch({ countMode: "penalty" })}
                className="text-primary focus:ring-primary"
              />
              감점형
            </label>
          </div>
          {draft.countMode === "add" ? (
            <div className="flex flex-col gap-1">
              <label htmlFor="rc-count-unit" className={labelClass}>
                건당 가산 점수
              </label>
              <input
                id="rc-count-unit"
                type="number"
                min={0}
                step="0.01"
                value={draft.countUnitScore}
                onChange={(e) => patch({ countUnitScore: e.target.value })}
                placeholder="예: 5"
                className={inputBase}
              />
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-gutter-sm">
              <div className="flex flex-col gap-1">
                <label htmlFor="rc-count-base" className={labelClass}>
                  기준 점수
                </label>
                <input
                  id="rc-count-base"
                  type="number"
                  min={0}
                  step="0.01"
                  value={draft.countBaseScore}
                  onChange={(e) => patch({ countBaseScore: e.target.value })}
                  placeholder="예: 20"
                  className={inputBase}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="rc-count-penalty" className={labelClass}>
                  건당 감점
                </label>
                <input
                  id="rc-count-penalty"
                  type="number"
                  min={0}
                  step="0.01"
                  value={draft.countPenaltyPerUnit}
                  onChange={(e) => patch({ countPenaltyPerUnit: e.target.value })}
                  placeholder="예: 2"
                  className={inputBase}
                />
              </div>
            </div>
          )}
        </div>
      ) : null}

      {scoringType === 6 ? (
        <div className="flex flex-col gap-gutter-sm">
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className={labelClass}>항목별 가중치</span>
              <button
                type="button"
                onClick={() =>
                  patch({ weightRows: [...draft.weightRows, { key: "", weight: "0.5" }] })
                }
                className={addRowClass}
              >
                <Icon name="add" className="text-[14px]" />
                항목 추가
              </button>
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="grid grid-cols-[1fr_96px_auto] items-center gap-gutter-xs px-0.5 font-label text-label-sm text-on-surface-variant">
                <span>항목명(선택)</span>
                <span className="text-right">가중치</span>
                <span className="w-10" aria-hidden="true" />
              </div>
              {draft.weightRows.map((row: WeightRowDraft, idx) => (
                <div key={idx} className="grid grid-cols-[1fr_96px_auto] items-center gap-gutter-xs">
                  <input
                    type="text"
                    aria-label={`가중치 ${idx + 1} 항목명`}
                    value={row.key}
                    onChange={(e) =>
                      patch({
                        weightRows: draft.weightRows.map((r, i) =>
                          i === idx ? { ...r, key: e.target.value } : r,
                        ),
                      })
                    }
                    placeholder="항목명 (비우면 순서별)"
                    className={inputBase}
                  />
                  <input
                    type="number"
                    aria-label={`가중치 ${idx + 1} 값`}
                    min={0}
                    step="0.01"
                    value={row.weight}
                    onChange={(e) =>
                      patch({
                        weightRows: draft.weightRows.map((r, i) =>
                          i === idx ? { ...r, weight: e.target.value } : r,
                        ),
                      })
                    }
                    placeholder="가중치"
                    className={cn(inputBase, "text-right")}
                  />
                  <button
                    type="button"
                    aria-label={`가중치 ${idx + 1} 삭제`}
                    onClick={() =>
                      patch({ weightRows: draft.weightRows.filter((_, i) => i !== idx) })
                    }
                    className={removeRowClass}
                  >
                    <Icon name="delete" className="text-[16px]" />
                  </button>
                </div>
              ))}
            </div>
          </div>
          <div className="grid md:grid-cols-2 gap-gutter-sm">
            <div className="flex flex-col gap-1">
              <label htmlFor="rc-weighted-base" className={labelClass}>
                기본 점수 (선택)
              </label>
              <input
                id="rc-weighted-base"
                type="number"
                step="0.01"
                value={draft.weightedBaseScore}
                onChange={(e) => patch({ weightedBaseScore: e.target.value })}
                placeholder="선택 입력"
                className={inputBase}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="rc-weighted-bonus" className={labelClass}>
                가산점 (선택)
              </label>
              <input
                id="rc-weighted-bonus"
                type="number"
                step="0.01"
                value={draft.weightedBonus}
                onChange={(e) => patch({ weightedBonus: e.target.value })}
                placeholder="선택 입력"
                className={inputBase}
              />
            </div>
          </div>
        </div>
      ) : null}

      {scoringType === 7 ? (
        <div className="flex flex-col gap-gutter-sm">
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className={labelClass}>백분위 구간표 (상위 % 이하)</span>
              <button
                type="button"
                onClick={() =>
                  patch({
                    percentileRows: [...draft.percentileRows, { cutoff: "", score: "0" }],
                  })
                }
                className={addRowClass}
              >
                <Icon name="add" className="text-[14px]" />
                구간 추가
              </button>
            </div>
            <div className="flex flex-col gap-1.5">
              {draft.percentileRows.map((row: PercentileRowDraft, idx) => (
                <div key={idx} className="flex items-center gap-gutter-xs">
                  <span className="shrink-0 font-label text-label-sm text-on-surface-variant">
                    상위
                  </span>
                  <input
                    type="number"
                    aria-label={`백분위 ${idx + 1} 기준 (%)`}
                    min={0.01}
                    max={100}
                    step="0.01"
                    value={row.cutoff}
                    onChange={(e) =>
                      patch({
                        percentileRows: draft.percentileRows.map((r, i) =>
                          i === idx ? { ...r, cutoff: e.target.value } : r,
                        ),
                      })
                    }
                    placeholder="%"
                    className={cn(inputBase, "w-20! shrink-0 text-right")}
                  />
                  <span className="shrink-0 font-label text-label-sm text-on-surface-variant">
                    % 이하 →
                  </span>
                  <input
                    type="number"
                    aria-label={`백분위 ${idx + 1} 부여 점수`}
                    min={0}
                    step="0.01"
                    value={row.score}
                    onChange={(e) =>
                      patch({
                        percentileRows: draft.percentileRows.map((r, i) =>
                          i === idx ? { ...r, score: e.target.value } : r,
                        ),
                      })
                    }
                    placeholder="점수"
                    className={cn(inputBase, "flex-1 text-right")}
                  />
                  <button
                    type="button"
                    aria-label={`백분위 ${idx + 1} 삭제`}
                    onClick={() =>
                      patch({
                        percentileRows: draft.percentileRows.filter((_, i) => i !== idx),
                      })
                    }
                    className={removeRowClass}
                  >
                    <Icon name="delete" className="text-[16px]" />
                  </button>
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="rc-pct-fallback" className={labelClass}>
              기준 초과 시 기본 점수 (선택)
            </label>
            <input
              id="rc-pct-fallback"
              type="number"
              min={0}
              step="0.01"
              value={draft.percentileFallbackScore}
              onChange={(e) => patch({ percentileFallbackScore: e.target.value })}
              placeholder="비우면 0점"
              className={inputBase}
            />
          </div>
        </div>
      ) : null}

      {scoringType === 8 ? (
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <span className={labelClass}>정성 평가 루브릭 등급표</span>
            <button
              type="button"
              onClick={() =>
                patch({ rubricRows: [...draft.rubricRows, { level: "", score: "0" }] })
              }
              className={addRowClass}
            >
              <Icon name="add" className="text-[14px]" />
              등급 추가
            </button>
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="grid grid-cols-[1fr_96px_auto] items-center gap-gutter-xs px-0.5 font-label text-label-sm text-on-surface-variant">
              <span>등급명</span>
              <span className="text-right">부여 점수</span>
              <span className="w-10" aria-hidden="true" />
            </div>
            {draft.rubricRows.map((row: RubricRowDraft, idx) => (
              <div key={idx} className="grid grid-cols-[1fr_96px_auto] items-center gap-gutter-xs">
                <input
                  type="text"
                  aria-label={`루브릭 ${idx + 1} 등급명`}
                  value={row.level}
                  onChange={(e) =>
                    patch({
                      rubricRows: draft.rubricRows.map((r, i) =>
                        i === idx ? { ...r, level: e.target.value } : r,
                      ),
                    })
                  }
                  placeholder="등급명 (예: 상)"
                  className={inputBase}
                />
                <input
                  type="number"
                  aria-label={`루브릭 ${idx + 1} 점수`}
                  min={0}
                  step="0.01"
                  value={row.score}
                  onChange={(e) =>
                    patch({
                      rubricRows: draft.rubricRows.map((r, i) =>
                        i === idx ? { ...r, score: e.target.value } : r,
                      ),
                    })
                  }
                  placeholder="점수"
                  className={cn(inputBase, "text-right")}
                />
                <button
                  type="button"
                  aria-label={`루브릭 ${idx + 1} 삭제`}
                  onClick={() =>
                    patch({ rubricRows: draft.rubricRows.filter((_, i) => i !== idx) })
                  }
                  className={removeRowClass}
                >
                  <Icon name="delete" className="text-[16px]" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

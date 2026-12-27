"use client";

import { useMemo, useState } from "react";
import {
  SCORING_TYPE_BY_CODE,
  normalizeRuleTable,
  toScoringTypeCode,
  type RuleTableRow,
  type ScoringTypeCode,
} from "@/app/admin/criteria/areas";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ApiError, apiPatch, apiPost, parseNormalizedNumber } from "@/lib/api";

export type ItemEditData = {
  mode?: "create" | "edit";
  areaId?: number;
  areaName?: string;
  item?: {
    item_id: number;
    name: string;
    target_grade?: number;
    scoring_type: number | string;
    max_score: number;
    requires_evidence?: boolean;
    is_active?: boolean;
    rule_config?: Record<string, unknown> | null;
  };
  defaultTargetGrade?: number;
  onSaved?: () => void | Promise<void>;
};

const SCORING_CODES = [1, 2, 3, 4, 5, 6, 7, 8] as const;

export default function ItemEditDialog() {
  const data = useDialogData<ItemEditData>({});
  const { close } = useDialog();
  const isEdit = data.mode === "edit" || Boolean(data.item?.item_id);

  const [name, setName] = useState(data.item?.name ?? "");
  const [scoringType, setScoringType] = useState<ScoringTypeCode>(
    toScoringTypeCode(data.item?.scoring_type ?? 3),
  );
  const [targetGrade, setTargetGrade] = useState<number>(
    data.item?.target_grade ?? data.defaultTargetGrade ?? 0,
  );
  const [maxScore, setMaxScore] = useState(
    data.item?.max_score !== undefined ? String(data.item.max_score) : "40",
  );
  const [requiresEvidence, setRequiresEvidence] = useState(data.item?.requires_evidence ?? true);
  const [isActive, setIsActive] = useState(data.item?.is_active ?? true);
  const [tableRows, setTableRows] = useState<RuleTableRow[]>(() => {
    const normalized = normalizeRuleTable(data.item?.rule_config?.table);
    return normalized.length > 0
      ? normalized
      : [
          { label: "대상", score: 40 },
          { label: "금상", score: 35 },
          { label: "은상", score: 30 },
          { label: "장려상", score: 20 },
        ];
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ruleConfig = useMemo<Record<string, unknown>>(() => {
    const base: Record<string, unknown> = {
      ...(data.item?.rule_config ?? {}),
      type: SCORING_TYPE_BY_CODE[scoringType],
      max_score: parseNormalizedNumber(maxScore) ?? 0,
    };
    if (scoringType === 3 || scoringType === 8) {
      // BE validate_rule_config: table/rubric은 반드시 list[dict]여야 한다.
      base.table = tableRows
        .filter((row) => row.label.trim())
        .map((row) => ({
          label: row.label.trim(),
          score: Number.isFinite(row.score) ? row.score : 0,
        }));
    } else {
      delete base.table;
    }
    return base;
  }, [data.item?.rule_config, scoringType, maxScore, tableRows]);

  function updateRow(index: number, patch: Partial<RuleTableRow>) {
    setTableRows((prev) => prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row)));
  }

  function addRow() {
    setTableRows((prev) => [...prev, { label: "", score: 0 }]);
  }

  function removeRow(index: number) {
    setTableRows((prev) => prev.filter((_, idx) => idx !== index));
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
      setError("상한 점수는 0 ~ 999.99 범위의 숫자여야 합니다.");
      return;
    }
    if (!Number.isInteger(targetGrade) || targetGrade < 0 || targetGrade > 3) {
      setError("대상 학년은 전체(0) 또는 1~3학년이어야 합니다.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      if (isEdit && data.item?.item_id) {
        await apiPatch(`/criteria/items/${data.item.item_id}`, {
          name: trimmedName,
          max_score: parsedMax,
          scoring_type: scoringType,
          rule_config: ruleConfig,
          is_active: isActive,
        });
      } else {
        if (!data.areaId) {
          throw new ApiError({
            status: 400,
            errorCode: "MISSING_AREA_ID",
            message: "항목을 추가할 인증 영역 정보가 없습니다.",
          });
        }
        await apiPost(`/criteria/areas/${data.areaId}/items`, {
          name: trimmedName,
          target_grade: targetGrade,
          max_score: parsedMax,
          scoring_type: scoringType,
          requires_evidence: requiresEvidence,
          rule_config: ruleConfig,
          is_active: isActive,
        });
      }
      await data.onSaved?.();
      close();
    } catch (err) {
      setError(err instanceof Error ? err.message : "항목 저장 중 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="rule-config-title"
      describedBy="rule-config-desc"
      className="max-w-[720px]"
    >
      <DialogHeader
        titleId="rule-config-title"
        title={isEdit ? "세부 평가 항목 수정" : "세부 평가 항목 추가"}
        descriptionId="rule-config-desc"
        description={
          data.areaName
            ? `${data.areaName} 영역의 배점 유형(1~8)과 rule_config 규칙을 구성합니다`
            : "항목별 배점 유형과 점수 환산 규칙을 구성합니다"
        }
      />
      <form aria-busy={isSubmitting} onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
          >
            <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
            <span className="min-w-0 break-words">{error}</span>
          </div>
        ) : null}
        <fieldset disabled={isSubmitting} className="contents">
          <div className="grid grid-cols-12 gap-gutter-md">
            <div className="col-span-12 md:col-span-5 flex flex-col gap-gutter-xs">
              <label htmlFor="cfg-name" className="font-label text-label-md text-on-surface">
                항목명
              </label>
              <input
                id="cfg-name"
                name="name"
                type="text"
                required
                maxLength={100}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="예: 교내·외 대회"
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="col-span-8 md:col-span-4 flex flex-col gap-gutter-xs">
              <label htmlFor="cfg-type" className="font-label text-label-md text-on-surface">
                배점 유형 (코드 1~8)
              </label>
              <select
                id="cfg-type"
                name="scoring_type"
                value={scoringType}
                onChange={(event) => setScoringType(Number(event.target.value) as ScoringTypeCode)}
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-mono text-mono-sm text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              >
                {SCORING_CODES.map((code) => (
                  <option key={code} value={code}>
                    {code} · {SCORING_TYPE_BY_CODE[code]}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-4 md:col-span-3 flex flex-col gap-gutter-xs">
              <label htmlFor="cfg-cap" className="font-label text-label-md text-on-surface">
                상한 점수
              </label>
              <input
                id="cfg-cap"
                name="max_score"
                type="number"
                min={0}
                max={999.99}
                step="0.01"
                required
                value={maxScore}
                onChange={(event) => setMaxScore(event.target.value)}
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-12 gap-gutter-md items-center">
            <div className="col-span-6 md:col-span-4 flex flex-col gap-gutter-xs">
              <label htmlFor="cfg-grade" className="font-label text-label-md text-on-surface">
                대상 학년 (target_grade)
              </label>
              <select
                id="cfg-grade"
                name="target_grade"
                disabled={isEdit}
                value={targetGrade}
                onChange={(event) => setTargetGrade(Number(event.target.value))}
                className="w-full min-h-10 px-gutter-md py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
              >
                <option value={0}>0 · 전체 학년</option>
                <option value={1}>1 · 1학년</option>
                <option value={2}>2 · 2학년</option>
                <option value={3}>3 · 3학년</option>
              </select>
            </div>
            {!isEdit ? (
              <label className="col-span-6 md:col-span-4 flex items-center gap-gutter-sm pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={requiresEvidence}
                  onChange={(event) => setRequiresEvidence(event.target.checked)}
                  className="rounded border-outline-variant text-primary focus:ring-primary"
                />
                <span className="font-body text-body-md text-on-surface">증빙 자료 필수</span>
              </label>
            ) : null}
            <label className="col-span-6 md:col-span-4 flex items-center gap-gutter-sm pt-5 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(event) => setIsActive(event.target.checked)}
                className="rounded border-outline-variant text-primary focus:ring-primary"
              />
              <span className="font-body text-body-md text-on-surface">활성 상태</span>
            </label>
          </div>

          {scoringType === 3 || scoringType === 8 ? (
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-on-surface">
                  배점 구간표 (list[dict])
                </span>
                <button
                  type="button"
                  onClick={addRow}
                  className="inline-flex items-center gap-1 font-label text-label-md text-primary hover:underline"
                >
                  <Icon name="add" className="text-[16px]" />
                  구간 추가
                </button>
              </div>
              <div className="bg-surface-container-lowest rounded-md border border-outline-variant/40 overflow-hidden">
                <table className="w-full border-collapse text-left">
                  <thead className="bg-surface-container-low/70 border-b border-outline-variant/40">
                    <tr>
                      <th
                        scope="col"
                        className="px-gutter-md py-gutter-xs font-label text-label-md text-on-surface-variant"
                      >
                        구간/등급명 (label)
                      </th>
                      <th
                        scope="col"
                        className="px-gutter-md py-gutter-xs font-label text-label-md text-on-surface-variant text-right"
                      >
                        점수 (score)
                      </th>
                      <th scope="col" className="px-gutter-sm py-gutter-xs w-12">
                        <span className="sr-only">삭제</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/30">
                    {tableRows.map((row, index) => (
                      <tr key={index}>
                        <td className="px-gutter-md py-gutter-xs">
                          <input
                            type="text"
                            aria-label={`구간 ${index + 1} 이름`}
                            value={row.label}
                            onChange={(event) => updateRow(index, { label: event.target.value })}
                            placeholder="예: 대상"
                            className="w-full px-gutter-sm py-1 rounded-sm border border-outline-variant/50 bg-surface-container-low font-body text-body-sm text-on-surface"
                          />
                        </td>
                        <td className="px-gutter-md py-gutter-xs text-right">
                          <input
                            type="number"
                            aria-label={`구간 ${index + 1} 점수`}
                            min={0}
                            step="0.01"
                            value={row.score}
                            onChange={(event) =>
                              updateRow(index, { score: Number(event.target.value) })
                            }
                            className="w-24 px-gutter-sm py-1 rounded-sm border border-outline-variant/50 bg-surface-container-low font-title text-title-sm text-on-surface text-right tabular-nums"
                          />
                        </td>
                        <td className="px-gutter-sm py-gutter-xs text-right">
                          <button
                            type="button"
                            aria-label={`구간 ${index + 1} 삭제`}
                            onClick={() => removeRow(index)}
                            className="p-1 rounded-sm text-on-surface-variant hover:text-error hover:bg-error-container/40"
                          >
                            <Icon name="delete" className="text-[16px]" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface-variant">
              rule_config JSON 미리보기 (읽기 전용)
            </span>
            <pre className="rounded-md bg-surface-container-lowest border border-outline-variant/40 p-gutter-md font-mono text-mono-sm text-on-surface overflow-x-auto tabular-nums">
              {JSON.stringify(ruleConfig)}
            </pre>
          </div>
          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
              <Icon name="save" className="text-[18px]" />
              {isSubmitting ? "저장 중..." : "저장"}
            </Button>
          </DialogFooter>
        </fieldset>
      </form>
    </DialogFrame>
  );
}

"use client";

import { useState } from "react";
import {
  SCORING_TYPE_LABELS,
  buildRuleConfigFromDraft,
  createRuleConfigDraft,
  findDuplicateWeightKey,
  getAvailableScoringTypes,
  hasConfiguredRuleEntries,
  isDesignatedHourlyItem,
  validateRuleConfigDraft,
  type CriteriaItemModel,
  type RuleConfigDraft,
  type ScoringTypeCode,
} from "@/app/admin/criteria/areas";
import { RuleConfigEditor } from "@/app/admin/criteria/rule-config-editor";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ApiError, criteriaApi, parseNormalizedNumber } from "@/lib/api";

export type ItemEditData = {
  areaId: number;
  areaName: string;
  /** 같은 학년도의 다른 영역으로 이동할 때 선택할 수 있는 영역 목록 */
  areas?: Array<{ area_id: number; name: string; max_score?: number }>;
  /** 넘기면 이 항목을 고치고, 없으면 새로 만든다 */
  item?: CriteriaItemModel;
  defaultTargetGrade?: number;
  /** 마감된 학년도의 항목은 내용만 보인다 */
  readOnly?: boolean;
  onSaved?: () => void | Promise<void>;
};


export default function ItemEditDialog() {
  const data = useDialogData<ItemEditData>({ areaId: 0, areaName: "" });
  const { close } = useDialog();
  const { item, readOnly = false } = data;
  const hasSavedRule = hasConfiguredRuleEntries(item?.scoring_type ?? null, item?.rule_config);

  const [areaId, setAreaId] = useState<number>(item?.area_id ?? data.areaId);
  const [name, setName] = useState(item?.name ?? "");
  const [scoringType, setScoringType] = useState<ScoringTypeCode>(item?.scoring_type ?? 3);
  const [targetGrade, setTargetGrade] = useState<number>(
    item?.target_grade ?? data.defaultTargetGrade ?? 0,
  );
  const [maxScore, setMaxScore] = useState(String(item?.max_score ?? 40));
  const [requiresEvidence, setRequiresEvidence] = useState(true);
  const [isActive, setIsActive] = useState(item?.is_active ?? true);
  const [initialDraft] = useState<RuleConfigDraft>(() =>
    createRuleConfigDraft(item?.rule_config, item?.max_score ?? 40),
  );
  const [draft, setDraft] = useState(initialDraft);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const selectedAreaName =
    data.areas?.find((candidate) => candidate.area_id === areaId)?.name ?? data.areaName;
  const isPersonalityArea = selectedAreaName.replace(/\s+/g, "") === "인성/직업의식";
  const duplicateKey = scoringType === 6 ? findDuplicateWeightKey(draft) : null;
  const allowHourly = isDesignatedHourlyItem(selectedAreaName, name);
  const availableScoringCodes = getAvailableScoringTypes(
    selectedAreaName,
    name,
    item?.scoring_type ?? null,
  );

  function handleNameChange(nextName: string) {
    setName(nextName);
    if (scoringType === 4 && !isDesignatedHourlyItem(selectedAreaName, nextName)) {
      setScoringType(1);
    }
  }

  function handleAreaChange(nextAreaId: number) {
    setAreaId(nextAreaId);
    const nextAreaName =
      data.areas?.find((candidate) => candidate.area_id === nextAreaId)?.name ?? data.areaName;
    if (scoringType === 4 && !isDesignatedHourlyItem(nextAreaName, name)) {
      setScoringType(1);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isSubmitting || readOnly) return;
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("항목명을 입력하세요.");
      return;
    }
    const parsedMax = parseNormalizedNumber(maxScore);
    if (!Number.isFinite(parsedMax) || parsedMax < 0 || parsedMax > 999.99) {
      setError("상한 점수는 0 ~ 999.99 범위의 숫자여야 합니다.");
      return;
    }

    // 배점 규칙을 건드리지 않았으면 저장된 규칙을 그대로 둔다. 화면이 모르는 값까지 지우지 않기 위해서다.
    const keepsSavedRule =
      hasSavedRule && draft === initialDraft && scoringType === item?.scoring_type;
    const draftError = keepsSavedRule ? null : validateRuleConfigDraft(scoringType, draft);
    if (draftError) {
      setError(draftError);
      return;
    }
    const ruleConfig = keepsSavedRule
      ? { ...item?.rule_config, max_score: parsedMax }
      : buildRuleConfigFromDraft(scoringType, draft, parsedMax);

    setIsSubmitting(true);
    setError(null);
    try {
      if (item) {
        await criteriaApi.updateItem(item.item_id, {
          ...(areaId !== data.areaId ? { area_id: areaId } : {}),
          name: trimmedName,
          max_score: parsedMax,
          scoring_type: scoringType,
          rule_config: ruleConfig,
          is_active: isActive,
        });
      } else {
        await criteriaApi.createItem(data.areaId, {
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
      setError(err instanceof ApiError ? err.message : "항목 저장 중 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!item || isSubmitting || readOnly) return;
    if (
      !window.confirm(
        `「${item.name}」 세부 평가 항목을 삭제할까요?\n이미 학생 실적이 제출된 항목은 삭제되지 않습니다.`,
      )
    ) {
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      await criteriaApi.deleteItem(item.item_id, true);
      await data.onSaved?.();
      close();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "항목 삭제 중 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="rule-config-title"
      describedBy="rule-config-desc"
      busy={isSubmitting}
      className="max-w-[720px]"
    >
      <DialogHeader
        titleId="rule-config-title"
        title={readOnly ? "세부 평가 항목" : item ? "세부 평가 항목 수정" : "세부 평가 항목 추가"}
        descriptionId="rule-config-desc"
        description={
          readOnly
            ? "마감된 학년도의 항목이라 볼 수만 있습니다"
            : `${selectedAreaName} 영역의 배점 유형과 배점 규칙을 정합니다`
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
        <fieldset disabled={isSubmitting || readOnly} className="contents">
          {isPersonalityArea ? (
            <div
              role="note"
              className="flex items-start gap-gutter-sm rounded-md bg-surface-container-low border border-outline-variant/40 px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface-variant"
            >
              <Icon name="info" className="text-[18px] text-primary shrink-0 mt-0.5" />
              <span>
                인성/직업의식 영역의 출결 점수(기본 10점, 미인정 결석 1점·지각/조퇴/결과 각 0.2점
                감점)는 출결 데이터를 읽어 자동 계산되므로 세부 평가 항목에 출결을 별도로 입력하지
                않아도 됩니다.
              </span>
            </div>
          ) : null}
          {item && data.areas && data.areas.length > 1 ? (
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="cfg-area" className="font-label text-label-md text-on-surface">
                인증 영역
              </label>
              <select
                id="cfg-area"
                name="area_id"
                value={areaId}
                onChange={(event) => handleAreaChange(Number(event.target.value))}
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              >
                {data.areas.map((candidate) => (
                  <option key={candidate.area_id} value={candidate.area_id}>
                    {candidate.name}
                    {candidate.max_score !== undefined ? ` (상한 ${candidate.max_score}점)` : ""}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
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
                onChange={(event) => handleNameChange(event.target.value)}
                placeholder="예: 교내·외 대회"
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="col-span-8 md:col-span-4 flex flex-col gap-gutter-xs">
              <label htmlFor="cfg-type" className="font-label text-label-md text-on-surface">
                배점 유형
              </label>
              <select
                id="cfg-type"
                name="scoring_type"
                value={scoringType}
                onChange={(event) => setScoringType(Number(event.target.value) as ScoringTypeCode)}
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              >
                {availableScoringCodes.map((code) => {
                  const isLegacyOnly = code !== 1 && code !== 3 && !(code === 4 && allowHourly);
                  return (
                    <option key={code} value={code}>
                      {SCORING_TYPE_LABELS[code]}
                      {isLegacyOnly ? " (기존 설정 유지)" : ""}
                    </option>
                  );
                })}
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
                대상 학년
              </label>
              <select
                id="cfg-grade"
                name="target_grade"
                disabled={Boolean(item)}
                value={targetGrade}
                onChange={(event) => setTargetGrade(Number(event.target.value))}
                className="w-full min-h-10 px-gutter-md py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
              >
                <option value={0}>전체 학년</option>
                <option value={1}>1학년</option>
                <option value={2}>2학년</option>
                <option value={3}>3학년</option>
              </select>
            </div>
            {!item ? (
              <label className="col-span-6 md:col-span-4 flex items-center gap-gutter-sm pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={requiresEvidence}
                  onChange={(event) => setRequiresEvidence(event.target.checked)}
                  className="rounded-xs border-outline-variant text-primary focus:ring-primary"
                />
                <span className="font-body text-body-md text-on-surface">증빙 자료 필수</span>
              </label>
            ) : null}
            <label className="col-span-6 md:col-span-4 flex items-center gap-gutter-sm pt-5 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(event) => setIsActive(event.target.checked)}
                className="rounded-xs border-outline-variant text-primary focus:ring-primary"
              />
              <span className="font-body text-body-md text-on-surface">사용</span>
            </label>
          </div>

          {item && !hasSavedRule ? (
            <p
              role="note"
              className="rounded-md bg-warning-container text-on-warning-container px-gutter-md py-gutter-sm font-body text-body-sm"
            >
              {readOnly
                ? "저장된 배점 규칙이 없습니다."
                : "현재 저장된 배점 규칙이 없어 기본 입력값(예시)을 미리 채워두었습니다. 수정 후 저장해야 반영됩니다."}
            </p>
          ) : null}
          {readOnly && item && !hasSavedRule ? null : (
            <RuleConfigEditor scoringType={scoringType} draft={draft} onChange={setDraft} />
          )}
          {duplicateKey ? (
            <p
              role="alert"
              className="rounded-md bg-warning-container text-on-warning-container px-gutter-md py-gutter-sm font-body text-body-sm"
            >
              가중치 항목명 ‘{duplicateKey}’이(가) 겹칩니다. 서로 다른 이름으로 바꿔야 저장됩니다.
            </p>
          ) : null}
        </fieldset>
        <DialogFooter>
          <div className={item && !readOnly ? "flex w-full items-center justify-between gap-gutter-sm" : "flex items-center gap-gutter-sm"}>
            {item && !readOnly ? (
              <Button
                variant="dangerText"
                size="compact"
                pill
                type="button"
                disabled={isSubmitting}
                onClick={() => void handleDelete()}
                className="gap-1"
              >
                <Icon name="delete" className="text-[18px]" />
                삭제
              </Button>
            ) : null}
            <div className="flex items-center gap-gutter-sm">
              <Button variant="text" size="compact" pill closesDialog>
                {readOnly ? "닫기" : "취소"}
              </Button>
              {readOnly ? null : (
                <Button
                  variant="primary"
                  size="md"
                  pill
                  type="submit"
                  disabled={isSubmitting}
                  className="gap-gutter-sm"
                >
                  <Icon name="save" className="text-[18px]" />
                  {isSubmitting ? "저장 중..." : "저장"}
                </Button>
              )}
            </div>
          </div>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

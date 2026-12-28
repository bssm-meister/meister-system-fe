"use client";

import { useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Switch } from "@/components/ui/switch";
import { ApiError, normalizeMinus, parseNormalizedNumber, pointsApi } from "@/lib/api";
import type { PointType, RuleView } from "@/lib/api/endpoints/points";

export type RuleEditDialogData = {
  rule?: RuleView | null;
  onSaved?: (saved: RuleView) => void;
  onDeleted?: (deletedRuleId: number) => void;
};

function formatSignedPoints(points: number): string {
  if (points > 0) return `+${points}`;
  if (points < 0) return `−${Math.abs(points)}`;
  return "0";
}

export default function RuleEditDialog() {
  const { close } = useDialog();
  const data = useDialogData<RuleEditDialogData>({});
  const rule = data.rule ?? null;
  const isEdit = Boolean(rule?.id);

  const [code, setCode] = useState(rule?.code ?? "");
  const [relatedArea, setRelatedArea] = useState(rule?.related_area ?? "");
  const [name, setName] = useState(rule?.name ?? "");
  const [type, setType] = useState<PointType>(rule?.type ?? "DEMERIT");
  const [pointsText, setPointsText] = useState(
    rule ? formatSignedPoints(rule.points) : "−3",
  );
  const [description, setDescription] = useState(rule?.description ?? "");
  const [isActive, setIsActive] = useState(rule?.is_active ?? true);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    if (!rule?.id || isSubmitting) return;
    setError(null);
    setIsSubmitting(true);
    try {
      await pointsApi.deleteRule(rule.id);
      data.onDeleted?.(rule.id);
      close();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "생활규정 삭제 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
      );
      setConfirmingDelete(false);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    setError(null);

    const normalizedPointsText = normalizeMinus(pointsText).replace(/^\+/, "").trim();
    const parsedPoints = parseNormalizedNumber(normalizedPointsText);
    if (!Number.isFinite(parsedPoints) || parsedPoints === 0) {
      setError("기본 배점을 0이 아닌 숫자로 입력해 주세요.");
      return;
    }
    if (type === "MERIT" && parsedPoints < 0) {
      setError("상점 배점은 양수로 입력해 주세요.");
      return;
    }
    if (type === "DEMERIT" && parsedPoints > 0) {
      setError("벌점 배점은 음수(예: -3)로 입력해 주세요.");
      return;
    }
    if (!name.trim()) {
      setError("항목명을 입력해 주세요.");
      return;
    }
    const normalizedCode = code.trim().toUpperCase();
    if (!isEdit && !/^[A-Z0-9][A-Z0-9_-]{0,19}$/.test(normalizedCode)) {
      setError("규정 코드는 영문 대문자·숫자·_- 조합(최대 20자)으로 입력해 주세요.");
      return;
    }

    setIsSubmitting(true);
    try {
      let saved: RuleView;
      if (isEdit && rule) {
        // BE RuleUpdate(StrictBaseModel)는 code 필드를 허용하지 않으며 수정 시 code/type은 읽기 전용이다.
        saved = await pointsApi.updateRule(rule.id, {
          name: name.trim(),
          points: parsedPoints,
          description: description.trim() || null,
          related_area: relatedArea.trim() || null,
          is_active: isActive,
        });
      } else {
        saved = await pointsApi.createRule({
          code: normalizedCode,
          name: name.trim(),
          type,
          points: parsedPoints,
          description: description.trim() || null,
          related_area: relatedArea.trim() || null,
          is_active: isActive,
        });
      }
      data.onSaved?.(saved);
      close();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "생활규정 저장 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="rule-edit-title"
      describedBy="rule-edit-desc"
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="rule-edit-title"
        title={isEdit ? "생활규정 항목 수정" : "생활규정 항목 등록"}
        descriptionId="rule-edit-desc"
        description={
          isEdit
            ? "기존 규정의 코드와 구분은 변경할 수 없으며, 항목명·배점·설명을 수정합니다"
            : "상벌점 부여 시 기본 적용되는 규정 코드와 배점을 등록합니다"
        }
      />
      <form
        aria-busy={isSubmitting}
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-gutter-md"
      >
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
          <div className="grid grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="rule-code" className="font-label text-label-md text-on-surface">
                규정 코드{isEdit ? " (읽기 전용)" : ""}
              </label>
              <input
                id="rule-code"
                name="code"
                type="text"
                required={!isEdit}
                readOnly={isEdit}
                disabled={isEdit}
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase())}
                placeholder="예: DM-04"
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest disabled:bg-surface-container-low disabled:text-on-surface-variant font-mono text-body-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="rule-cat" className="font-label text-label-md text-on-surface">
                분류(영역)
              </label>
              <input
                id="rule-cat"
                name="related_area"
                type="text"
                value={relatedArea}
                onChange={(event) => setRelatedArea(event.target.value)}
                placeholder="예: 기숙사"
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="rule-name" className="font-label text-label-md text-on-surface">
              항목명
            </label>
            <input
              id="rule-name"
              name="name"
              type="text"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="예: 점호 불참"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="grid grid-cols-2 gap-gutter-md items-end">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">
                구분{isEdit ? " (읽기 전용)" : ""}
              </span>
              {isEdit ? (
                <div
                  aria-readonly="true"
                  className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-low flex items-center font-label text-label-lg text-on-surface-variant"
                >
                  {type === "MERIT" ? "상점" : "벌점"}
                </div>
              ) : (
                <SegmentedControl
                  label="상벌점 구분"
                  defaultIndex={type === "MERIT" ? 0 : 1}
                  items={[{ label: "상점" }, { label: "벌점", tone: "error" }]}
                  onChange={(index) => {
                    const nextType: PointType = index === 0 ? "MERIT" : "DEMERIT";
                    setType(nextType);
                    const abs = Math.abs(parseNormalizedNumber(pointsText) || 3);
                    setPointsText(nextType === "MERIT" ? `+${abs}` : `-${abs}`);
                  }}
                />
              )}
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="rule-score" className="font-label text-label-md text-on-surface">
                기본 배점
              </label>
              <input
                id="rule-score"
                name="points"
                type="text"
                inputMode="decimal"
                required
                value={pointsText}
                onChange={(event) => setPointsText(event.target.value)}
                onBlur={() => setPointsText((current) => normalizeMinus(current))}
                className={
                  type === "DEMERIT"
                    ? "w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-error tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                    : "w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-primary tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                }
              />
            </div>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="rule-desc" className="font-label text-label-md text-on-surface">
              설명
            </label>
            <input
              id="rule-desc"
              name="description"
              type="text"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="사전 외박·외출 승인 없이 기숙사 정기 점호에 불참한 경우"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="rounded-md bg-surface-container-lowest border border-outline-variant/40 px-gutter-md py-gutter-sm flex items-center justify-between">
            <span className="font-title text-title-md text-on-surface">사용 중</span>
            <Switch aria-label="사용 중" checked={isActive} onCheckedChange={setIsActive} />
          </div>
          {isEdit && confirmingDelete ? (
            <div
              role="alert"
              className="rounded-md bg-error-container/70 border border-error/30 px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm"
            >
              <span className="font-body text-body-sm text-on-error-container">
                이 규정을 삭제할까요? 삭제 후에는 상벌점 부여 목록에서 제외됩니다.
              </span>
              <div className="flex items-center gap-gutter-xs shrink-0">
                <Button
                  type="button"
                  variant="text"
                  size="sm"
                  disabled={isSubmitting}
                  onClick={() => setConfirmingDelete(false)}
                >
                  취소
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={isSubmitting}
                  onClick={() => void handleDelete()}
                >
                  삭제 확인
                </Button>
              </div>
            </div>
          ) : null}
        </fieldset>
        <DialogFooter>
          {isEdit && !confirmingDelete ? (
            <Button
              variant="destructive"
              size="compact"
              pill
              type="button"
              disabled={isSubmitting}
              onClick={() => setConfirmingDelete(true)}
              className="mr-auto gap-gutter-xs"
            >
              <Icon name="delete" className="text-[18px]" />
              규정 삭제
            </Button>
          ) : null}
          <Button variant="text" size="compact" pill closesDialog disabled={isSubmitting}>
            취소
          </Button>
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
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

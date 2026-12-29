"use client";

import { useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Switch } from "@/components/ui/switch";
import { ApiError, parseNormalizedNumber, pointsApi } from "@/lib/api";
import type { PointType, RuleView } from "@/lib/api/endpoints/points";

export type RuleEditDialogData = {
  /** 넘기면 이 규정을 고치고, 없으면 새로 만든다 */
  rule?: RuleView;
  onSaved?: () => void | Promise<void>;
};

export default function RuleEditDialog() {
  const { close } = useDialog();
  const data = useDialogData<RuleEditDialogData>({});
  const rule = data.rule;

  const [code, setCode] = useState(rule?.code ?? "");
  const [relatedArea, setRelatedArea] = useState(rule?.related_area ?? "");
  const [name, setName] = useState(rule?.name ?? "");
  const [type, setType] = useState<PointType>(rule?.type ?? "DEMERIT");
  // 상점·벌점은 구분에서 고르므로 배점은 부호 없이 받는다.
  const [pointsText, setPointsText] = useState(rule ? String(Math.abs(rule.points)) : "3");
  const [description, setDescription] = useState(rule?.description ?? "");
  const [isActive, setIsActive] = useState(rule?.is_active ?? true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    setError(null);

    const magnitude = parseNormalizedNumber(pointsText);
    if (!Number.isFinite(magnitude) || magnitude <= 0) {
      setError("기본 배점을 0보다 큰 숫자로 입력해 주세요.");
      return;
    }
    if (!name.trim()) {
      setError("항목명을 입력해 주세요.");
      return;
    }
    const normalizedCode = code.trim().toUpperCase();
    if (!rule && !/^[A-Z0-9][A-Z0-9_-]{0,19}$/.test(normalizedCode)) {
      setError("규정 코드는 영문 대문자·숫자·밑줄(_)·하이픈(-)으로 20자까지 입력해 주세요.");
      return;
    }

    setIsSubmitting(true);
    try {
      const common = {
        name: name.trim(),
        description: description.trim() || null,
        related_area: relatedArea.trim() || null,
        is_active: isActive,
      };
      if (rule) {
        // 저장된 부호를 그대로 따른다. 코드와 구분은 등록한 뒤에 바꿀 수 없다.
        await pointsApi.updateRule(rule.id, {
          ...common,
          points: rule.points < 0 ? -magnitude : magnitude,
        });
      } else {
        await pointsApi.createRule({
          ...common,
          code: normalizedCode,
          type,
          points: type === "DEMERIT" ? -magnitude : magnitude,
        });
      }
      await data.onSaved?.();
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
      busy={isSubmitting}
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="rule-edit-title"
        title={rule ? "생활규정 수정" : "생활규정 추가"}
        descriptionId="rule-edit-desc"
        description={
          rule
            ? "규정 코드와 상점·벌점 구분은 바꿀 수 없습니다"
            : "상벌점을 줄 때 고를 규정과 기본 배점을 등록합니다"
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
                규정 코드
              </label>
              <input
                id="rule-code"
                name="code"
                type="text"
                required
                disabled={Boolean(rule)}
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
                구분
              </span>
              {rule ? (
                <div className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-low flex items-center font-label text-label-lg text-on-surface-variant">
                  {type === "MERIT" ? "상점" : "벌점"}
                </div>
              ) : (
                <SegmentedControl
                  label="상벌점 구분"
                  defaultIndex={type === "MERIT" ? 0 : 1}
                  items={[{ label: "상점" }, { label: "벌점", tone: "error" }]}
                  onChange={(index) => setType(index === 0 ? "MERIT" : "DEMERIT")}
                />
              )}
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="rule-score" className="font-label text-label-md text-on-surface">
                기본 배점 (점)
              </label>
              <input
                id="rule-score"
                name="points"
                type="text"
                inputMode="decimal"
                required
                value={pointsText}
                onChange={(event) => setPointsText(event.target.value)}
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
            <span className="font-title text-title-md text-on-surface">사용</span>
            <Switch aria-label="사용" checked={isActive} onCheckedChange={setIsActive} />
          </div>
        </fieldset>
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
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

"use client";

import { useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ApiError, criteriaApi, parseNormalizedNumber } from "@/lib/api";

export type AreaEditData = {
  areaId?: number;
  name?: string;
  maxScore?: number;
  ratio?: number | null;
  description?: string | null;
  onSaved?: () => void | Promise<void>;
};

export default function AreaEditDialog() {
  const data = useDialogData<AreaEditData>({});
  const { close } = useDialog();

  const [name, setName] = useState(data.name ?? "");
  const [maxScore, setMaxScore] = useState(
    data.maxScore !== undefined ? String(data.maxScore) : "",
  );
  const [ratioPct, setRatioPct] = useState(
    data.ratio !== undefined && data.ratio !== null ? String(data.ratio) : "",
  );
  const [description, setDescription] = useState(data.description ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!data.areaId) {
      setError("수정할 영역 ID가 없습니다. 영역 목록에서 영역을 선택해 열어 주세요.");
      return;
    }
    const trimmedName = name.trim();
    const payload: {
      name?: string;
      max_score?: number;
      ratio?: number;
      weight?: number;
      description?: string | null;
    } = {};

    if (trimmedName) {
      payload.name = trimmedName;
    } else {
      setError("영역명을 입력하세요.");
      return;
    }

    if (maxScore.trim() !== "") {
      const parsedMax = parseNormalizedNumber(maxScore);
      if (parsedMax === null || parsedMax < 0 || parsedMax > 9999.99) {
        setError("만점은 0 ~ 9999.99 범위여야 합니다.");
        return;
      }
      payload.max_score = parsedMax;
    }

    if (ratioPct.trim() !== "") {
      const parsedRatio = parseNormalizedNumber(ratioPct);
      if (parsedRatio === null || parsedRatio < 0 || parsedRatio > 100) {
        setError("비율(%)은 0 ~ 100 범위여야 합니다.");
        return;
      }
      // BE AreaUpdate: weight와 ratio가 함께 있으면 같은 백분율이어야 한다.
      payload.ratio = parsedRatio;
      payload.weight = parsedRatio;
    }

    payload.description = description.trim() ? description.trim() : null;

    setIsSubmitting(true);
    setError(null);
    try {
      await criteriaApi.updateArea(data.areaId, payload);
      await data.onSaved?.();
      close();
    } catch (err) {
      setError(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : "영역 정보 저장 중 오류가 발생했습니다.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="area-edit-title"
      describedBy="area-edit-desc"
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="area-edit-title"
        title="영역 정보 수정"
        descriptionId="area-edit-desc"
        description="인증 영역의 명칭과 만점·비율(%)을 수정합니다"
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
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="area-name" className="font-label text-label-md text-on-surface">
              영역명
            </label>
            <input
              id="area-name"
              name="name"
              type="text"
              required
              maxLength={60}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="예: 외국어 능력"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="grid grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="area-max" className="font-label text-label-md text-on-surface">
                만점
              </label>
              <input
                id="area-max"
                name="max_score"
                type="number"
                min={0}
                max={9999.99}
                step="0.01"
                value={maxScore}
                onChange={(event) => setMaxScore(event.target.value)}
                placeholder="예: 180"
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="area-ratio" className="font-label text-label-md text-on-surface">
                비율 (ratio_pct, %)
              </label>
              <input
                id="area-ratio"
                name="ratio_pct"
                type="number"
                min={0}
                max={100}
                step="0.01"
                value={ratioPct}
                onChange={(event) => setRatioPct(event.target.value)}
                placeholder="예: 20"
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="area-desc" className="font-label text-label-md text-on-surface">
              설명
            </label>
            <textarea
              id="area-desc"
              name="description"
              rows={3}
              maxLength={5000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="영역에 대한 평가 기준 설명을 입력하세요."
              className="w-full px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
            />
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

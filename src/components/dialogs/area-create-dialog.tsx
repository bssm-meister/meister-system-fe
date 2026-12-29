"use client";

import { useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ApiError, criteriaApi, parseNormalizedNumber, useAcademicYear } from "@/lib/api";

export type AreaCreateData = {
  year?: number;
  defaultGrade?: number;
  onSaved?: (createdAreaId: number) => void | Promise<void>;
};

export default function AreaCreateDialog() {
  const data = useDialogData<AreaCreateData>({});
  const { close } = useDialog();
  const { year: contextYear } = useAcademicYear();
  const activeYear = data.year ?? contextYear;

  const [name, setName] = useState("");
  const [grade, setGrade] = useState<number>(data.defaultGrade ?? 0);
  const [maxScore, setMaxScore] = useState("100");
  const [ratioPct, setRatioPct] = useState("0");
  const [displayOrder, setDisplayOrder] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("영역명을 입력하세요.");
      return;
    }

    const parsedMax = parseNormalizedNumber(maxScore);
    if (!Number.isFinite(parsedMax) || parsedMax <= 0 || parsedMax > 999.99) {
      setError("만점은 0 초과 ~ 999.99 이하 숫자여야 합니다.");
      return;
    }

    const parsedRatio = ratioPct.trim() === "" ? 0 : parseNormalizedNumber(ratioPct);
    if (!Number.isFinite(parsedRatio) || parsedRatio < 0 || parsedRatio > 100) {
      setError("비율(%)은 0 ~ 100 범위여야 합니다.");
      return;
    }

    let parsedOrder: number | undefined;
    if (displayOrder.trim() !== "") {
      const orderNum = Number(displayOrder);
      if (!Number.isInteger(orderNum) || orderNum < 0 || orderNum > 99) {
        setError("표시 순서는 0 ~ 99 사이의 정수여야 합니다.");
        return;
      }
      parsedOrder = orderNum;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const created = await criteriaApi.createArea(activeYear, {
        name: trimmedName,
        grade,
        max_score: parsedMax,
        weight: parsedRatio,
        ratio: parsedRatio,
        ...(parsedOrder !== undefined ? { display_order: parsedOrder } : {}),
        description: description.trim() ? description.trim() : null,
      });
      await data.onSaved?.(created.area_id);
      close();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "인증 영역 추가 중 오류가 발생했습니다.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="area-create-title"
      describedBy="area-create-desc"
      busy={isSubmitting}
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="area-create-title"
        title="인증 영역 추가"
        descriptionId="area-create-desc"
        description={`${activeYear}학년도 인증 영역을 새로 만듭니다`}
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
            <div className="col-span-12 sm:col-span-8 flex flex-col gap-gutter-xs">
              <label htmlFor="create-area-name" className="font-label text-label-md text-on-surface">
                영역명
              </label>
              <input
                id="create-area-name"
                name="name"
                type="text"
                required
                maxLength={100}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="예: 전공 심화 역량"
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="col-span-12 sm:col-span-4 flex flex-col gap-gutter-xs">
              <label htmlFor="create-area-grade" className="font-label text-label-md text-on-surface">
                대상 학년
              </label>
              <select
                id="create-area-grade"
                name="grade"
                value={grade}
                onChange={(event) => setGrade(Number(event.target.value))}
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              >
                <option value={0}>전체 학년</option>
                <option value={1}>1학년</option>
                <option value={2}>2학년</option>
                <option value={3}>3학년</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="create-area-max" className="font-label text-label-md text-on-surface">
                만점
              </label>
              <input
                id="create-area-max"
                name="max_score"
                type="number"
                min={0.01}
                max={999.99}
                step="0.01"
                required
                value={maxScore}
                onChange={(event) => setMaxScore(event.target.value)}
                placeholder="100"
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="create-area-ratio" className="font-label text-label-md text-on-surface">
                비율 (%)
              </label>
              <input
                id="create-area-ratio"
                name="weight"
                type="number"
                min={0}
                max={100}
                step="0.01"
                value={ratioPct}
                onChange={(event) => setRatioPct(event.target.value)}
                placeholder="0"
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="create-area-order" className="font-label text-label-md text-on-surface">
                순서 (선택)
              </label>
              <input
                id="create-area-order"
                name="display_order"
                type="number"
                min={0}
                max={99}
                step="1"
                value={displayOrder}
                onChange={(event) => setDisplayOrder(event.target.value)}
                placeholder="자동"
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="create-area-desc" className="font-label text-label-md text-on-surface">
              설명 (선택)
            </label>
            <textarea
              id="create-area-desc"
              name="description"
              rows={3}
              maxLength={5000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="영역의 평가 기준이나 안내 문구를 입력하세요."
              className="w-full px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
            />
          </div>
          <div className="rounded-md bg-surface-container-low/80 px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
            <Icon name="info" className="text-[18px] text-on-surface-variant mt-0.5 shrink-0" />
            <p className="font-body text-body-sm text-on-surface-variant text-pretty">
              영역을 만든 뒤 세부 평가 항목을 추가합니다. 비율의 합이 100%가 되도록 &lsquo;영역 비율
              일괄 수정&rsquo;에서 맞추세요.
            </p>
          </div>
          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
              <Icon name="add_circle" className="text-[18px]" />
              {isSubmitting ? "추가 중..." : "영역 추가"}
            </Button>
          </DialogFooter>
        </fieldset>
      </form>
    </DialogFrame>
  );
}

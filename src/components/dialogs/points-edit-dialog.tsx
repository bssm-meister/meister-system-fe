"use client";

import { useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import {
  ApiError,
  isOptimisticLockConflict,
  normalizeDate,
  normalizeMinus,
  parseNormalizedNumber,
  pointsApi,
} from "@/lib/api";
import type { PointView } from "@/lib/api/endpoints/points";
import { cn } from "@/lib/cn";
import { formatPoints, kindTextClass, kindTone, type PointRecord } from "@/lib/points";

export type PointsEditData = PointRecord & {
  pointId?: number;
  version?: number;
  reason?: string;
  onSaved?: (updated: PointView) => void;
  onConflict?: () => void;
};

const example: PointsEditData = {
  id: "example",
  date: "2026-11-25",
  name: "학생",
  studentId: "",
  kind: "벌점",
  item: "기숙사 점호 불참",
  points: 3,
  grantedBy: "",
};

export default function PointsEditDialog() {
  const { close } = useDialog();
  const data = useDialogData<PointsEditData>(example);
  const { date, name, studentId, kind, item, points, pointId, version, reason: initialReason } =
    data;

  const [pointsText, setPointsText] = useState(formatPoints(kind, Math.abs(points)));
  const [occurredAt, setOccurredAt] = useState(normalizeDate(date));
  const [reason, setReason] = useState(initialReason ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isConflict, setIsConflict] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    setError(null);
    setIsConflict(false);

    const normalizedRaw = normalizeMinus(pointsText).replace(/^\+/, "").trim();
    const parsedPoints = parseNormalizedNumber(normalizedRaw);
    const isoDate = normalizeDate(occurredAt);
    const trimmedReason = reason.trim();

    if (!Number.isFinite(parsedPoints) || parsedPoints === 0) {
      setError("점수를 0이 아닌 숫자로 입력해 주세요.");
      return;
    }
    const signedPoints =
      kind === "상점" ? Math.abs(parsedPoints) : -Math.abs(parsedPoints);
    if (kind === "상점" && parsedPoints < 0) {
      setError("상점은 양수(+점수)로 입력해 주세요.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
      setError("발생일을 YYYY-MM-DD 형식으로 입력해 주세요.");
      return;
    }
    if (!trimmedReason) {
      setError("수정 사유를 입력해 주세요.");
      return;
    }
    if (!pointId || !version) {
      setError("수정 대상 식별자 또는 버전 정보가 없습니다. 새로고침 후 다시 시도해 주세요.");
      return;
    }

    setIsSubmitting(true);
    try {
      const updated = await pointsApi.update(pointId, {
        version,
        points: signedPoints,
        reason: trimmedReason,
        occurred_at: isoDate,
      });
      data.onSaved?.(updated);
      close();
    } catch (err) {
      if (isOptimisticLockConflict(err)) {
        setIsConflict(true);
        setError("다른 사용자가 먼저 이 기록을 수정했습니다. 최신 목록을 다시 불러온 뒤 수정해 주세요.");
      } else {
        setError(
          err instanceof ApiError
            ? err.message
            : "상벌점 수정 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="points-edit-title"
      describedBy="points-edit-desc"
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="points-edit-title"
        title="상벌점 수정"
        descriptionId="points-edit-desc"
        description="부여된 상벌점 기록의 점수와 발생일·사유를 수정합니다"
      />
      <form
        aria-busy={isSubmitting}
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-gutter-md"
      >
        {error ? (
          <div
            role="alert"
            className="flex flex-col gap-gutter-xs px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
          >
            <div className="flex items-start gap-gutter-sm">
              <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
              <span className="min-w-0 break-words">{error}</span>
            </div>
            {isConflict && data.onConflict ? (
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    data.onConflict?.();
                    close();
                  }}
                >
                  최신 내역 새로고침
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
        <fieldset disabled={isSubmitting} className="contents">
          <div className="flex items-center gap-gutter-sm">
            <span className="font-label text-label-md text-on-surface-variant">대상 학생</span>
            <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-surface-container-lowest border border-outline-variant/60 text-on-surface">
              <span className="w-5 h-5 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-label-sm">
                {name[0] ?? "학"}
              </span>
              <span className="font-label text-label-md tabular-nums">
                {name} {studentId}
              </span>
            </span>
          </div>
          <div className="rounded-md bg-surface-container-lowest border border-outline-variant/40 px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md">
            <div className="flex flex-col">
              <span className="font-label text-label-md text-on-surface-variant">생활규정 항목</span>
              <span className="font-title text-title-md text-on-surface">{item}</span>
            </div>
            <Badge tone={kindTone[kind]}>{kind}</Badge>
          </div>
          <div className="grid grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="edit-score" className="font-label text-label-md text-on-surface">
                점수
              </label>
              <input
                id="edit-score"
                name="points"
                type="text"
                inputMode="decimal"
                required
                value={pointsText}
                onChange={(event) => setPointsText(event.target.value)}
                onBlur={() => setPointsText((current) => normalizeMinus(current))}
                className={cn(
                  "w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20",
                  kindTextClass[kind],
                )}
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="edit-date" className="font-label text-label-md text-on-surface">
                발생일
              </label>
              <input
                id="edit-date"
                name="date"
                type="text"
                required
                placeholder="YYYY-MM-DD"
                value={occurredAt}
                onChange={(event) => setOccurredAt(event.target.value)}
                onBlur={() => setOccurredAt((current) => normalizeDate(current))}
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between">
              <label htmlFor="edit-reason" className="font-label text-label-md text-on-surface">
                수정 사유 (필수)
              </label>
              <span className="font-label text-label-sm text-error">필수 입력</span>
            </div>
            <textarea
              id="edit-reason"
              name="reason"
              required
              rows={2}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className="w-full px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
              placeholder="예: 사감 교사 확인 결과 발생일을 바로잡음"
            />
          </div>
        </fieldset>
        <DialogFooter>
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
            <Icon name="edit" className="text-[18px]" />
            {isSubmitting ? "수정 중..." : "수정"}
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

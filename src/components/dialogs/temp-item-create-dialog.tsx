"use client";

import { useState } from "react";
import { ErrorNotice } from "@/components/ui/error-notice";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";
import { SCORE_LIMIT } from "@/app/teacher/evidence/scores";
import { Field, fieldClass, FormError } from "@/app/teacher/form-parts";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ApiError, criteriaApi, parseNormalizedNumber, useAcademicYear } from "@/lib/api";
import {
  emptyRecordDraft,
  type RecordDraft,
  type RecordRegisterData,
} from "./record-register-dialog";

export type TempItemCreateData = {
  /** 실적 등록에서 넘어왔을 때 쓰던 내용. 만들거나 그만두면 이 내용으로 돌아간다. */
  draft?: RecordDraft;
};

export default function TempItemCreateDialog() {
  const { draft } = useDialogData<TempItemCreateData>({});
  const { close, open } = useDialog();
  const { year } = useAcademicYear();

  const [areaId, setAreaId] = useState(draft?.areaId ?? 0);
  const [name, setName] = useState("");
  const [maxScore, setMaxScore] = useState("");
  const [targetGrade, setTargetGrade] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const criteria = useKeyedLoad(`areas:${year}`, async () =>
    (await criteriaApi.getTree({ year })).areas,
  );

  function openRegister(next: RecordDraft) {
    const data: RecordRegisterData = { draft: next };
    open("record-register", { data });
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isSubmitting) return;
    const trimmedName = name.trim();
    const parsedMax = parseNormalizedNumber(maxScore);
    if (!areaId || !trimmedName) {
      setError("인증 영역과 항목 이름을 입력해 주세요.");
      return;
    }
    if (!(parsedMax > 0 && parsedMax <= SCORE_LIMIT)) {
      setError(`만점은 0보다 크고 ${SCORE_LIMIT} 이하인 숫자로 입력해 주세요.`);
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const created = await criteriaApi.createTemporaryItem({
        area_id: areaId,
        name: trimmedName,
        max_score: parsedMax,
        target_grade: targetGrade,
      });
      openRegister({
        ...(draft ?? emptyRecordDraft()),
        areaId,
        item: {
          item_id: created.item_id,
          area_id: areaId,
          name: trimmedName,
          max_score: parsedMax,
          target_grade: targetGrade,
        },
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "임시 항목을 만들지 못했습니다.");
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="temp-item-title"
      describedBy="temp-item-desc"
      busy={isSubmitting}
      onClose={draft ? () => openRegister(draft) : close}
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="temp-item-title"
        title="임시 항목 만들기"
        descriptionId="temp-item-desc"
        description="인증 기준에 없는 활동을 인정할 때 씁니다. 항목을 만들면 이어서 그 항목으로 실적을 등록합니다."
      />
      <form
        aria-busy={isSubmitting}
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-gutter-md"
      >
        {error ? <FormError message={error} /> : null}
        {criteria.error ? <ErrorNotice onRetry={criteria.reload}>{criteria.error}</ErrorNotice> : null}
        <fieldset disabled={isSubmitting} className="contents">
          <Field label="인증 영역 (필수)" htmlFor="temp-area">
            <select
              id="temp-area"
              required
              value={areaId || ""}
              onChange={(event) => setAreaId(Number(event.target.value))}
              className={fieldClass}
            >
              <option value="">
                {criteria.isLoading ? "불러오는 중..." : "영역을 골라 주세요"}
              </option>
              {(criteria.data ?? []).map((area) => (
                <option key={area.area_id} value={area.area_id}>
                  {area.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="항목 이름 (필수)" htmlFor="temp-name">
            <input
              id="temp-name"
              type="text"
              required
              maxLength={100}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="예: 산학협력 해커톤 멘토링"
              className={fieldClass}
            />
          </Field>
          <div className="grid grid-cols-2 gap-gutter-md">
            <Field label="만점 (필수)" htmlFor="temp-max-score">
              <input
                id="temp-max-score"
                type="number"
                inputMode="decimal"
                min={0.01}
                max={SCORE_LIMIT}
                step="0.01"
                required
                value={maxScore}
                onChange={(event) => setMaxScore(event.target.value)}
                className={fieldClass}
              />
            </Field>
            <Field label="대상 학년" htmlFor="temp-grade">
              <select
                id="temp-grade"
                value={targetGrade}
                onChange={(event) => setTargetGrade(Number(event.target.value))}
                className={fieldClass}
              >
                <option value={0}>전체 학년</option>
                <option value={1}>1학년</option>
                <option value={2}>2학년</option>
                <option value={3}>3학년</option>
              </select>
            </Field>
          </div>
          <p className="font-body text-body-sm text-on-surface-variant text-pretty">
            만든 교사만 쓸 수 있고, 실적을 한 번 등록하면 다시 쓸 수 없습니다. 학생이 보는 인증 기준과
            다음 학년도 기준에는 나오지 않습니다.
          </p>
        </fieldset>
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
            {draft ? "실적 등록으로 돌아가기" : "취소"}
          </Button>
          <Button size="md" pill type="submit" disabled={isSubmitting} className="gap-gutter-sm">
            {isSubmitting ? "만드는 중..." : "만들고 실적 등록"}
            <Icon name="arrow_forward" className="text-[18px]" />
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

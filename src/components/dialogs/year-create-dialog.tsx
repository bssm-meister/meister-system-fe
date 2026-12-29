"use client";

import { useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ApiError, criteriaApi, useAcademicYear, type YearStatus } from "@/lib/api";

export type YearCreateData = {
  /** 진급 준비처럼 만들 해가 정해져 있으면 넘긴다. 이때는 준비 상태로만 만든다. */
  targetYear?: number;
  sourceYear?: number;
  onSaved?: (createdYear: number) => void | Promise<void>;
};

export default function YearCreateDialog() {
  const data = useDialogData<YearCreateData>({});
  const { close } = useDialog();
  const { yearItems, year: currentYear, refreshYears } = useAcademicYear();
  // years는 등록된 학년도가 없으면 올해로 채워지므로, 실제로 등록된 학년도만 쓴다.
  const years = yearItems.map((item) => item.year);
  const hasYears = years.length > 0;
  const isTargetFixed = data.targetYear !== undefined;

  const [targetYear, setTargetYear] = useState(
    String(data.targetYear ?? (hasYears ? Math.max(...years) + 1 : currentYear)),
  );
  const [status, setStatus] = useState<YearStatus>(
    hasYears || isTargetFixed ? "GRACE_PERIOD" : "ACTIVE",
  );
  const [sourceYear, setSourceYear] = useState(data.sourceYear ?? years[0] ?? currentYear);
  const [shouldCopy, setShouldCopy] = useState(hasYears);
  /** 학년도는 만들었는데 복제에 실패했으면, 다시 누를 때 복제만 한다. */
  const [createdYear, setCreatedYear] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isSubmitting) return;
    const target = Number(targetYear);
    if (!Number.isInteger(target) || target < 2000 || target > 2100) {
      setError("학년도를 네 자리 숫자로 입력하세요. 예: 2027");
      return;
    }
    if (shouldCopy && sourceYear === target) {
      setError("기준을 가져올 학년도와 만들 학년도가 같습니다.");
      return;
    }
    const exists = createdYear === target || years.includes(target);
    if (exists && !shouldCopy) {
      setError(`${target}학년도는 이미 있습니다.`);
      return;
    }
    if (
      exists &&
      createdYear !== target &&
      !window.confirm(
        `${target}학년도는 이미 있습니다. ${sourceYear}학년도의 기준을 ${target}학년도로 복제할까요?`,
      )
    ) {
      return;
    }

    setIsSubmitting(true);
    setError(null);
    let created = exists;
    try {
      if (!exists) {
        await criteriaApi.createYear({ year: target, status });
        created = true;
        setCreatedYear(target);
      }
      if (shouldCopy) await criteriaApi.copyFromYear(target, sourceYear);
      await refreshYears();
      await data.onSaved?.(target);
      close();
    } catch (err) {
      const reason = err instanceof ApiError ? err.message : "잠시 후 다시 시도해 주세요.";
      setError(
        created
          ? `${target}학년도는 있지만 기준을 복제하지 못했습니다. 다시 누르면 복제만 다시 합니다. ${reason}`
          : `학년도를 만들지 못했습니다. ${reason}`,
      );
      if (created) await refreshYears();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="year-create-title"
      describedBy="year-create-desc"
      busy={isSubmitting}
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="year-create-title"
        title="학년도 만들기·복제"
        descriptionId="year-create-desc"
        description="새 학년도를 만들고 다른 해의 인증 기준을 가져옵니다"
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
          <div className="grid grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="new-year" className="font-label text-label-md text-on-surface">
                만들 학년도
              </label>
              <input
                id="new-year"
                name="year"
                type="number"
                min={2000}
                max={2100}
                required
                readOnly={isTargetFixed}
                value={targetYear}
                onChange={(event) => setTargetYear(event.target.value)}
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            {isTargetFixed ? null : (
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="new-year-status" className="font-label text-label-md text-on-surface">
                  상태
                </label>
                <select
                  id="new-year-status"
                  name="status"
                  value={status}
                  onChange={(event) => setStatus(event.target.value as YearStatus)}
                  className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                >
                  <option value="GRACE_PERIOD">준비·유예</option>
                  <option value="ACTIVE">운영 중</option>
                </select>
              </div>
            )}
          </div>

          {hasYears ? (
            <label className="rounded-md bg-surface-container-lowest border border-outline-variant/40 px-gutter-md py-gutter-sm flex items-center gap-gutter-sm cursor-pointer">
              <input
                type="checkbox"
                checked={shouldCopy}
                onChange={(event) => setShouldCopy(event.target.checked)}
                className="rounded-xs border-outline-variant text-primary focus:ring-primary"
              />
              <span className="font-body text-body-md text-on-surface">
                다른 해의 인증 기준을 함께 가져옵니다
              </span>
            </label>
          ) : (
            <div className="rounded-md bg-tertiary-container/60 text-on-tertiary-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
              <Icon name="info" className="text-[18px] shrink-0 mt-0.5" />
              <p className="font-body text-body-sm text-pretty">
                등록된 학년도가 없어 인증 기준을 가져오지 않고 첫 학년도를 만듭니다.
              </p>
            </div>
          )}

          {shouldCopy ? (
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="copy-source-year" className="font-label text-label-md text-on-surface">
                기준을 가져올 학년도
              </label>
              <select
                id="copy-source-year"
                name="source_year"
                value={sourceYear}
                onChange={(event) => setSourceYear(Number(event.target.value))}
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              >
                {years.map((item) => (
                  <option key={item} value={item}>
                    {item}학년도
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {shouldCopy ? (
            <div className="rounded-md bg-tertiary-container/60 text-on-tertiary-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
              <Icon name="info" className="text-[18px] shrink-0 mt-0.5" />
              <p className="font-body text-body-sm text-pretty">
                인증 영역, 평가 항목, 등급 급간, 담당 교사 배정을 모두 가져옵니다. 일부만 고를 수는
                없고, 한 번 쓰려고 만든 임시 항목은 빠집니다.
              </p>
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
              <Icon name="add_circle" className="text-[18px]" />
              {isSubmitting ? "만드는 중..." : shouldCopy ? "만들고 기준 가져오기" : "학년도 만들기"}
            </Button>
          </DialogFooter>
        </fieldset>
      </form>
    </DialogFrame>
  );
}

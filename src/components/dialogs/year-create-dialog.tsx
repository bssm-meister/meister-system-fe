"use client";

import { useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { criteriaApi, useAcademicYear, type YearStatus } from "@/lib/api";

export type YearCreateData = {
  onSaved?: (createdYear: number) => void | Promise<void>;
};

export default function YearCreateDialog() {
  const data = useDialogData<YearCreateData>({});
  const { close } = useDialog();
  const { yearItems, year: currentYear, refreshYears, setYear } = useAcademicYear();
  const realYears = yearItems.map((item) => item.year);

  const defaultNewYear = realYears.length > 0 ? Math.max(...realYears) + 1 : currentYear;
  const [targetYear, setTargetYear] = useState(String(defaultNewYear));
  const [status, setStatus] = useState<YearStatus>(realYears.length > 0 ? "GRACE_PERIOD" : "ACTIVE");
  const [sourceYear, setSourceYear] = useState(realYears.length > 0 ? String(realYears[0]) : "");
  const [shouldCopy, setShouldCopy] = useState(realYears.length > 0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsedTarget = Number(targetYear);
    if (!Number.isInteger(parsedTarget) || parsedTarget < 1000 || parsedTarget > 9998) {
      setError("올바른 학년도(1000 ~ 9998)를 입력하세요.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const exists = realYears.includes(parsedTarget);
      if (!exists) {
        await criteriaApi.createYear({ year: parsedTarget, status });
      }
      if (realYears.length > 0 && shouldCopy && sourceYear) {
        const parsedSource = Number(sourceYear);
        if (parsedSource === parsedTarget) {
          setError("복제 원본 학년도와 대상 학년도가 같을 수 없습니다.");
          setIsSubmitting(false);
          return;
        }
        await criteriaApi.copyFromYear(parsedTarget, parsedSource);
      }
      await refreshYears();
      setYear(parsedTarget);
      await data.onSaved?.(parsedTarget);
      close();
    } catch (err) {
      setError(err instanceof Error ? err.message : "학년도 생성/복제 중 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="year-create-title"
      describedBy="year-create-desc"
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="year-create-title"
        title="학년도 생성 · 전체 기준 복제"
        descriptionId="year-create-desc"
        description="새 학년도를 생성하고 이전 학년도의 전체 기준표를 일괄 복제합니다"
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
                대상 학년도
              </label>
              <input
                id="new-year"
                name="year"
                type="number"
                min={1000}
                max={9998}
                required
                value={targetYear}
                onChange={(event) => setTargetYear(event.target.value)}
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="new-year-status" className="font-label text-label-md text-on-surface">
                초기 상태
              </label>
              <select
                id="new-year-status"
                name="status"
                value={status}
                onChange={(event) => setStatus(event.target.value as YearStatus)}
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              >
                <option value="GRACE_PERIOD">GRACE_PERIOD (준비/유예)</option>
                <option value="ACTIVE">ACTIVE (활성)</option>
              </select>
            </div>
          </div>

          {realYears.length > 0 ? (
            <>
              <label className="rounded-md bg-surface-container-lowest border border-outline-variant/40 px-gutter-md py-gutter-sm flex items-center gap-gutter-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={shouldCopy}
                  onChange={(event) => setShouldCopy(event.target.checked)}
                  className="rounded border-outline-variant text-primary focus:ring-primary"
                />
                <span className="font-body text-body-md text-on-surface">
                  이전 학년도의 전체 기준표를 함께 복제합니다
                </span>
              </label>

              {shouldCopy ? (
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="copy-source-year"
                    className="font-label text-label-md text-on-surface"
                  >
                    복제 원본 학년도
                  </label>
                  <select
                    id="copy-source-year"
                    name="source_year"
                    value={sourceYear}
                    onChange={(event) => setSourceYear(event.target.value)}
                    className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                  >
                    {realYears.map((item) => (
                      <option key={item} value={item}>
                        {item}학년도
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              <div className="rounded-md bg-tertiary-container/60 text-on-tertiary-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
                <Icon name="info" className="text-[18px] shrink-0 mt-0.5" />
                <p className="font-body text-body-sm text-pretty">
                  백엔드 정책상 선택 복제 없이 전체 항목(인증 영역·평가 항목·담당 교사 매핑·등급
                  급간)이 일괄 복제되며, 일회용 임시 항목은 제외됩니다.
                </p>
              </div>
            </>
          ) : (
            <div className="rounded-md bg-tertiary-container/60 text-on-tertiary-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
              <Icon name="info" className="text-[18px] shrink-0 mt-0.5" />
              <p className="font-body text-body-sm text-pretty">
                등록된 기존 학년도가 없어 복제 없이 최초 학년도로 생성됩니다.
              </p>
            </div>
          )}
          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
              <Icon name="add_circle" className="text-[18px]" />
              {isSubmitting ? "처리 중..." : shouldCopy ? "생성 및 전체 복제" : "학년도 생성"}
            </Button>
          </DialogFooter>
        </fieldset>
      </form>
    </DialogFrame>
  );
}

"use client";

import { useEffect, useState } from "react";
import { mapCriteriaAreas, type CriteriaAreaModel } from "@/app/admin/criteria/areas";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { criteriaApi, parseNormalizedNumber, useAcademicYear } from "@/lib/api";

export type TempItemCreateData = {
  onCreated?: (item: { item_id: number; area_id: number; name: string }) => void;
};

export default function TempItemCreateDialog() {
  const data = useDialogData<TempItemCreateData>({});
  const { close, open } = useDialog();
  const { year } = useAcademicYear();

  const [areas, setAreas] = useState<CriteriaAreaModel[]>([]);
  const [areaId, setAreaId] = useState(0);
  const [name, setName] = useState("");
  const [maxScore, setMaxScore] = useState("20");
  const [targetGrade, setTargetGrade] = useState<string>("0");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void criteriaApi
      .getTree({ year })
      .then((tree) => {
        if (!active) return;
        const mapped = mapCriteriaAreas(tree.areas as Array<Record<string, unknown>>);
        setAreas(mapped);
        if (mapped[0]) setAreaId(mapped[0].area_id);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "영역 목록을 불러오지 못했습니다.");
        }
      });
    return () => {
      active = false;
    };
  }, [year]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!areaId) {
      setError("인증 영역을 선택하세요.");
      return;
    }
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("임시 항목명을 입력하세요.");
      return;
    }
    const parsedMax = parseNormalizedNumber(maxScore);
    if (parsedMax === null || parsedMax <= 0 || parsedMax > 999.99) {
      setError("배점 상한은 0 초과 ~ 999.99 이하 숫자여야 합니다.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      // BE TemporaryItemCreate: { area_id, name, max_score, target_grade? }
      const created = await criteriaApi.createTemporaryItem({
        area_id: areaId,
        name: trimmedName,
        max_score: parsedMax,
        target_grade: targetGrade === "all" ? undefined : Number(targetGrade),
      });
      if (data.onCreated) {
        data.onCreated({ item_id: created.item_id, area_id: areaId, name: created.name });
        close();
      } else {
        open("record-register", {
          data: {
            preselectedAreaId: areaId,
            preselectedItemId: created.item_id,
          },
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "임시 항목 생성 중 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="temp-item-dialog-title"
      describedBy="temp-item-dialog-desc"
      className="max-w-[560px] md:gap-gutter-lg"
    >
      <DialogHeader
        titleId="temp-item-dialog-title"
        title="일회용 임시 항목 만들기"
        descriptionId="temp-item-dialog-desc"
        description="기준표에 없는 활동을 한 번만 부여할 때 씁니다"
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
            <label htmlFor="temp-area" className="font-label text-label-md text-on-surface">
              영역
            </label>
            <select
              id="temp-area"
              value={areaId}
              onChange={(event) => setAreaId(Number(event.target.value))}
              className="w-full min-h-12 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-lg text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            >
              {areas.map((area) => (
                <option key={area.area_id} value={area.area_id}>
                  {area.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="temp-name" className="font-label text-label-md text-on-surface">
              항목명
            </label>
            <input
              id="temp-name"
              type="text"
              required
              maxLength={100}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="예: 2026 산학협력 특별 해커톤 멘토링 우수"
              className="w-full min-h-12 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-lg text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="grid grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="temp-max-score" className="font-label text-label-md text-on-surface">
                배점 상한
              </label>
              <input
                id="temp-max-score"
                type="number"
                min={0.01}
                max={999.99}
                step="0.01"
                required
                value={maxScore}
                onChange={(event) => setMaxScore(event.target.value)}
                className="w-full min-h-12 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-lg text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="temp-grade" className="font-label text-label-md text-on-surface">
                대상 학년 (선택)
              </label>
              <select
                id="temp-grade"
                value={targetGrade}
                onChange={(event) => setTargetGrade(event.target.value)}
                className="w-full min-h-12 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-lg text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              >
                <option value="all">전체 학년</option>
                <option value="0">공통 (0)</option>
                <option value="1">1학년</option>
                <option value="2">2학년</option>
                <option value="3">3학년</option>
              </select>
            </div>
          </div>
          <div
            role="note"
            className="rounded-md bg-surface-container-low/80 border border-outline-variant/40 p-gutter-md flex items-start gap-gutter-sm"
          >
            <Icon name="info" className="text-[18px] text-on-surface-variant mt-0.5 shrink-0" />
            <p className="font-body text-body-sm text-on-surface-variant text-pretty">
              만든 교사만 쓸 수 있고, 한 번 부여하면 바로 소비됩니다. 학생 기준표와 다음 학년도
              기준 복제에는 나오지 않습니다.
            </p>
          </div>
          <DialogFooter>
            <DialogCloseButton className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-9 rounded-full text-primary font-label hover:bg-primary-soft transition-colors whitespace-nowrap">
              <span className="font-label text-label-lg">취소</span>
            </DialogCloseButton>
            <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
              {isSubmitting ? "생성 중..." : "만들고 부여하기"}
              <Icon name="arrow_forward" className="text-[18px]" />
            </Button>
          </DialogFooter>
        </fieldset>
      </form>
    </DialogFrame>
  );
}

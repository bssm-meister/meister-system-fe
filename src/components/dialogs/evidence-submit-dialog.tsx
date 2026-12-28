"use client";

import { useEffect, useState } from "react";
import {
  SCORING_TYPE_BY_CODE,
  formatRates,
  mapCriteriaAreas,
  normalizeRuleTable,
  type CriteriaAreaModel,
  type CriteriaItemModel,
} from "@/app/admin/criteria/areas";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

function getRubricPreview(item: CriteriaItemModel): string | null {
  const cfg = item.rule_config;
  if (item.scoring_type === 2) {
    return `회차별 반영 비율: ${formatRates(cfg)}%`;
  }
  if (item.scoring_type === 3 || item.scoring_type === 8) {
    const rows = normalizeRuleTable(cfg?.table ?? cfg?.rubric ?? cfg?.brackets);
    if (rows.length > 0) {
      return rows.map((row) => `${row.label} ${row.score}점`).join(" · ");
    }
  }
  const single = cfg?.fixed_score ?? cfg?.score ?? cfg?.base_score;
  if (single !== undefined && single !== null && Number.isFinite(Number(single))) {
    return `기본 배점: ${Number(single)}점`;
  }
  return null;
}
import {
  aiApi,
  criteriaApi,
  normalizeDate,
  submissionsApi,
  todayKstIso,
  useAcademicYear,
  useAuth,
} from "@/lib/api";
import type { ClassifySubmissionResult } from "@/lib/api/endpoints/ai";

export type EvidenceSubmitData = {
  onSaved?: () => void | Promise<void>;
};

export default function EvidenceSubmitDialog() {
  const data = useDialogData<EvidenceSubmitData>({});
  const { close } = useDialog();
  const { user } = useAuth();
  const { year } = useAcademicYear();

  const [areas, setAreas] = useState<CriteriaAreaModel[]>([]);
  const [selectedAreaId, setSelectedAreaId] = useState(0);
  const [selectedItemId, setSelectedItemId] = useState(0);
  const [detail, setDetail] = useState("");
  const [activityDate, setActivityDate] = useState(todayKstIso());
  const [description, setDescription] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [confirmedMatch, setConfirmedMatch] = useState(false);
  const [aiResult, setAiResult] = useState<ClassifySubmissionResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const tree = await criteriaApi.getTree({
          year,
          ...(user?.grade ? { grade: user.grade } : {}),
        });
        if (!active) return;
        const mapped = mapCriteriaAreas(tree.areas as Array<Record<string, unknown>>);
        setAreas(mapped);
        if (mapped[0]) {
          setSelectedAreaId(mapped[0].area_id);
          setSelectedItemId(mapped[0].items[0]?.item_id ?? 0);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "평가 항목 목록을 불러오지 못했습니다.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [year, user?.grade]);

  const currentArea = areas.find((a) => a.area_id === selectedAreaId) ?? areas[0];
  const currentItems = currentArea?.items ?? [];
  const currentItem = currentItems.find((i) => i.item_id === selectedItemId) ?? currentItems[0];
  const rubricPreview = currentItem ? getRubricPreview(currentItem) : null;

  async function handleAiClassify() {
    const trimmedDetail = detail.trim();
    if (!trimmedDetail) {
      setError("AI 항목 추천을 받으려면 먼저 활동명 / 제목을 입력하세요.");
      return;
    }
    setAiLoading(true);
    setError(null);
    try {
      const result = await aiApi.classifySubmission({
        detail: trimmedDetail,
        ...(description.trim() ? { description: description.trim() } : {}),
      });
      setAiResult(result);

      let matchedArea: CriteriaAreaModel | undefined;
      let matchedItem: CriteriaItemModel | undefined;

      if (result.recommended_area_id) {
        matchedArea = areas.find((a) => a.area_id === result.recommended_area_id);
      }
      if (matchedArea && result.recommended_item_id) {
        matchedItem = matchedArea.items.find((i) => i.item_id === result.recommended_item_id);
      }
      if (!matchedItem && result.recommended_item_id) {
        for (const area of areas) {
          const found = area.items.find((i) => i.item_id === result.recommended_item_id);
          if (found) {
            matchedArea = area;
            matchedItem = found;
            break;
          }
        }
      }

      if (matchedArea) {
        setSelectedAreaId(matchedArea.area_id);
        setSelectedItemId(matchedItem?.item_id ?? matchedArea.items[0]?.item_id ?? 0);
        setConfirmedMatch(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI 항목 추천 요청에 실패했습니다.");
    } finally {
      setAiLoading(false);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!selectedItemId) {
      setError("세부 평가 항목을 선택하세요.");
      return;
    }
    if (!confirmedMatch) {
      setError("선택한 영역·항목과 증빙 자료가 일치함을 확인해 주세요.");
      return;
    }
    const trimmedDetail = detail.trim();
    if (!trimmedDetail) {
      setError("활동 제목을 입력하세요.");
      return;
    }
    const dateStr = normalizeDate(activityDate);
    if (!dateStr) {
      setError("활동일 형식(YYYY-MM-DD)이 올바르지 않습니다.");
      return;
    }
    if (currentItem?.requires_evidence && !file && !linkUrl.trim()) {
      setError("이 항목은 증빙 파일 또는 링크가 필수입니다.");
      return;
    }

    const form = new FormData();
    form.append("item_id", String(selectedItemId));
    form.append("detail", trimmedDetail);
    form.append("activity_date", dateStr);
    if (description.trim()) form.append("description", description.trim());
    if (linkUrl.trim()) form.append("link_url", linkUrl.trim());
    if (file) form.append("file", file);

    setIsSubmitting(true);
    setError(null);
    try {
      await submissionsApi.create(form);
      await data.onSaved?.();
      close();
    } catch (err) {
      setError(err instanceof Error ? err.message : "증빙 제출 중 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame labelledBy="sub-new-title" describedBy="sub-new-desc" className="max-w-[640px]">
      <DialogHeader
        titleId="sub-new-title"
        title="증빙 신규 제출"
        descriptionId="sub-new-desc"
        description="인증 영역과 세부 항목을 선택해 증빙 자료를 등록합니다"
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
        <fieldset disabled={isSubmitting || loading} className="contents">
          <div className="grid grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="sub-area" className="font-label text-label-md text-on-surface">
                영역
              </label>
              <select
                id="sub-area"
                value={selectedAreaId}
                onChange={(event) => {
                  const nextAreaId = Number(event.target.value);
                  setSelectedAreaId(nextAreaId);
                  const nextArea = areas.find((a) => a.area_id === nextAreaId);
                  setSelectedItemId(nextArea?.items[0]?.item_id ?? 0);
                  setConfirmedMatch(false);
                }}
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              >
                {areas.map((area) => (
                  <option key={area.area_id} value={area.area_id}>
                    {area.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="sub-item" className="font-label text-label-md text-on-surface">
                세부 항목
              </label>
              <select
                id="sub-item"
                value={selectedItemId}
                onChange={(event) => {
                  setSelectedItemId(Number(event.target.value));
                  setConfirmedMatch(false);
                }}
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              >
                {currentItems.map((item) => (
                  <option key={item.item_id} value={item.item_id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {currentArea && currentItem ? (
            <div
              role="note"
              className="rounded-md bg-surface-container-low border border-outline-variant/40 p-gutter-md flex flex-col gap-gutter-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
                <div className="flex flex-wrap items-center gap-gutter-xs min-w-0">
                  <Icon name="verified" className="text-[18px] text-primary shrink-0" />
                  <span className="font-title text-title-sm text-on-surface truncate">
                    {currentArea.name} › {currentItem.name}
                  </span>
                </div>
                <Badge tone={currentItem.requires_evidence ? "warning" : "neutral"} size="sm">
                  {currentItem.requires_evidence ? "증빙 필수" : "증빙 선택"}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-x-gutter-md gap-y-1 font-label text-label-md text-on-surface-variant tabular-nums">
                <span>
                  배점 유형: {currentItem.scoring_type} · {SCORING_TYPE_BY_CODE[currentItem.scoring_type]}
                </span>
                <span>상한 점수: {currentItem.max_score}점</span>
              </div>
              {rubricPreview ? (
                <p className="font-body text-body-sm text-on-surface-variant text-pretty tabular-nums">
                  {rubricPreview}
                </p>
              ) : null}
            </div>
          ) : null}
          <div className="grid md:grid-cols-3 gap-gutter-md">
            <div className="md:col-span-2 flex flex-col gap-gutter-xs">
              <label htmlFor="sub-title" className="font-label text-label-md text-on-surface">
                활동명 / 제목
              </label>
              <input
                id="sub-title"
                type="text"
                required
                maxLength={200}
                value={detail}
                onChange={(event) => setDetail(event.target.value)}
                placeholder="예: TOEIC 성적표 (2회차)"
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="sub-date" className="font-label text-label-md text-on-surface">
                활동일
              </label>
              <input
                id="sub-date"
                type="date"
                required
                value={activityDate}
                onChange={(event) => setActivityDate(event.target.value)}
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between gap-gutter-sm">
              <label htmlFor="sub-desc" className="font-label text-label-md text-on-surface">
                활동 설명 (선택)
              </label>
              <Button
                variant="tonal"
                size="sm"
                type="button"
                disabled={aiLoading || loading || isSubmitting}
                onClick={() => void handleAiClassify()}
                className="gap-1"
              >
                <Icon name="auto_awesome" className="text-[16px]" />
                {aiLoading ? "추천 분석 중..." : "AI 항목 추천"}
              </Button>
            </div>
            <textarea
              id="sub-desc"
              rows={2}
              maxLength={10000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="활동 내용이나 특이사항을 입력하세요."
              className="w-full px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface resize-none focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            {aiResult ? (
              <div
                role="status"
                className="rounded-md bg-primary-soft/60 border border-primary/25 px-gutter-sm py-gutter-xs flex flex-col gap-0.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
                  <span className="inline-flex items-center gap-1 font-label text-label-sm text-primary">
                    <Icon name="auto_awesome" className="text-[14px]" />
                    추천:{" "}
                    {aiResult.recommended_area_name ?? "미지정"}
                    {aiResult.recommended_item_name ? ` › ${aiResult.recommended_item_name}` : ""}
                  </span>
                  <Badge tone="info" size="sm" className="tabular-nums">
                    신뢰도{" "}
                    {Math.round(
                      aiResult.confidence <= 1 ? aiResult.confidence * 100 : aiResult.confidence,
                    )}
                    %
                  </Badge>
                </div>
                {aiResult.reason ? (
                  <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                    {aiResult.reason}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="sub-link" className="font-label text-label-md text-on-surface">
              증빙 링크 URL (선택)
            </label>
            <input
              id="sub-link"
              type="url"
              maxLength={500}
              value={linkUrl}
              onChange={(event) => setLinkUrl(event.target.value)}
              placeholder="https://..."
              className="w-full min-h-10 px-gutter-md py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">
              증빙 파일 {currentItem?.requires_evidence ? "(파일 또는 링크 필수)" : "(선택)"}
            </span>
            <label className="rounded-md border border-dashed border-outline bg-surface-container-lowest p-gutter-md flex items-center justify-between gap-gutter-md cursor-pointer hover:bg-surface-container-low/50">
              <div className="flex items-center gap-gutter-sm min-w-0">
                <div className="w-9 h-9 rounded-sm bg-primary-soft text-on-primary-soft flex items-center justify-center shrink-0">
                  <Icon name={file ? "description" : "upload_file"} className="text-[20px]" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-label text-label-lg text-on-surface truncate">
                    {file ? `${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)` : "파일을 선택하세요"}
                  </span>
                  <span className="font-label text-label-md text-on-surface-variant">
                    PDF·이미지 · 최대 10MB
                  </span>
                </div>
              </div>
              <span className="font-label text-label-md text-primary shrink-0">
                {file ? "변경" : "선택"}
              </span>
              <input
                type="file"
                className="sr-only"
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              />
            </label>
          </div>
          <label className="rounded-md bg-primary-soft/50 border border-primary/20 px-gutter-md py-gutter-sm flex items-start gap-gutter-sm cursor-pointer">
            <input
              type="checkbox"
              checked={confirmedMatch}
              onChange={(event) => {
                setConfirmedMatch(event.target.checked);
                if (event.target.checked) setError(null);
              }}
              className="mt-0.5 rounded border-outline-variant text-primary focus:ring-primary"
            />
            <span className="font-body text-body-sm text-on-surface">
              선택한 영역·항목({currentArea?.name ?? "영역"} › {currentItem?.name ?? "항목"})과
              제출할 증빙 자료가 일치함을 확인했습니다.
            </span>
          </label>
          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button
              variant="primary"
              size="md"
              pill
              type="submit"
              disabled={!confirmedMatch || !currentItem || isSubmitting || loading}
              className="gap-gutter-sm"
            >
              <Icon name="upload_file" className="text-[18px]" />
              {isSubmitting ? "제출 중..." : "제출"}
            </Button>
          </DialogFooter>
        </fieldset>
      </form>
    </DialogFrame>
  );
}

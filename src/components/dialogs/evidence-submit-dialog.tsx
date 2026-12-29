"use client";

import { useState } from "react";
import {
  getFixedScoreValue,
  getLookupTableOptions,
  isStudentSubmittableArea,
  isVolunteerSubmissionItem,
  mapCriteriaAreas,
  summarizeRuleConfig,
  type CriteriaAreaModel,
} from "@/app/admin/criteria/areas";
import { ErrorNotice } from "@/components/ui/error-notice";
import { SubmittedDialog } from "@/components/dialogs/submitted-dialog";
import { uploadHint, uploadSizeError } from "@/lib/upload-limit";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldError, useFieldProblem } from "@/components/ui/field-error";
import { FilePicker } from "@/components/ui/file-picker";
import { Icon } from "@/components/ui/icon";
import {
  aiApi,
  ApiError,
  criteriaApi,
  submissionsApi,
  todayKstIso,
  useAcademicYear,
  useAuth,
} from "@/lib/api";
import type { ClassifySubmissionResult } from "@/lib/api/endpoints/ai";
import { notifyDataChanged } from "@/lib/data-events";

const inputClass =
  "w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 aria-invalid:border-error";

/** AI가 고른 항목을 지금 학년도 기준에서 찾는다. 기준에 없으면 null */
function findRecommendation(areas: CriteriaAreaModel[], result: ClassifySubmissionResult) {
  const byItem = areas.find((area) =>
    area.items.some((item) => item.item_id === result.recommended_item_id),
  );
  if (byItem) return { areaId: byItem.area_id, itemId: result.recommended_item_id };
  const byArea = areas.find((area) => area.area_id === result.recommended_area_id);
  return byArea ? { areaId: byArea.area_id, itemId: null } : null;
}

export default function EvidenceSubmitDialog() {
  const { user } = useAuth();
  const { year } = useAcademicYear();
  const grade = user?.grade ?? undefined;
  const criteria = useKeyedLoad(`${year}:${grade ?? ""}`, async () => {
    const tree = await criteriaApi.getTree({ year, grade });
    return mapCriteriaAreas(tree.areas as Array<Record<string, unknown>>)
      .filter((area) => isStudentSubmittableArea(area.name))
      .map((area) => ({
        ...area,
        items: area.items.filter((entry) => !isVolunteerSubmissionItem(area.name, entry)),
      }))
      .filter((area) => area.items.length > 0);
  });
  const areas = criteria.data ?? [];

  const [areaId, setAreaId] = useState<number | null>(null);
  const [itemId, setItemId] = useState<number | null>(null);
  const [detail, setDetail] = useState("");
  const [achievedValue, setAchievedValue] = useState("");
  const [activityDate, setActivityDate] = useState(todayKstIso());
  const [description, setDescription] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [confirmedMatch, setConfirmedMatch] = useState(false);
  const [aiResult, setAiResult] = useState<ClassifySubmissionResult | null>(null);
  const [aiMatched, setAiMatched] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const field = useFieldProblem();

  const area = areas.find((entry) => entry.area_id === areaId) ?? areas[0];
  const item = area?.items.find((entry) => entry.item_id === itemId) ?? area?.items[0];
  const rule = item ? summarizeRuleConfig(item.scoring_type, item.rule_config, item.max_score) : "";
  const isFixedItem = item?.scoring_type === 1;
  const fixedScore = isFixedItem ? getFixedScoreValue(item?.rule_config, item?.max_score) : null;
  const lookupOptions =
    item?.scoring_type === 3 ? getLookupTableOptions(item?.rule_config) : [];
  const isLookupDropdown = item?.scoring_type === 3 && lookupOptions.length > 0;

  function selectItem(nextAreaId: number, nextItemId: number | null) {
    setAreaId(nextAreaId);
    setItemId(nextItemId);
    setAchievedValue("");
    setConfirmedMatch(false);
  }

  async function handleAiClassify() {
    const trimmedDetail = detail.trim();
    if (!trimmedDetail) {
      field.report({
        id: "sub-title",
        message: "AI 추천을 받으려면 먼저 활동명을 입력해 주세요.",
      });
      return;
    }
    setAiLoading(true);
    setError(null);
    try {
      const result = await aiApi.classifySubmission({
        detail: trimmedDetail,
        ...(description.trim() ? { description: description.trim() } : {}),
      });
      const match = findRecommendation(areas, result);
      setAiResult(result);
      setAiMatched(match !== null);
      if (match) selectItem(match.areaId, match.itemId ?? null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "AI 추천을 받지 못했습니다.");
    } finally {
      setAiLoading(false);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isSubmitting || !item) return;
    const trimmedDetail = detail.trim();
    if (!trimmedDetail) {
      field.report({ id: "sub-title", message: "활동명을 입력해 주세요." });
      return;
    }
    if (isLookupDropdown && !achievedValue) {
      setError("성취 등급·구간을 선택해 주세요.");
      return;
    }
    if (item.requires_evidence && !file && !linkUrl.trim()) {
      field.report({
        id: "sub-file",
        message: "이 항목은 자료가 꼭 필요합니다. 파일을 고르거나 아래에 링크를 적어 주세요.",
      });
      return;
    }
    const sizeError = uploadSizeError(file);
    if (sizeError) {
      field.report({ id: "sub-file", message: sizeError });
      return;
    }
    if (!confirmedMatch) {
      field.report({
        id: "sub-confirm",
        message: "자료가 고른 항목에 맞는지 확인한 뒤 이 칸에 표시해 주세요.",
      });
      return;
    }

    const form = new FormData();
    form.append("item_id", String(item.item_id));
    form.append("detail", trimmedDetail);
    form.append("activity_date", activityDate);
    if (isLookupDropdown && achievedValue) form.append("achieved_value", achievedValue);
    if (description.trim()) form.append("description", description.trim());
    if (linkUrl.trim()) form.append("link_url", linkUrl.trim());
    if (file) form.append("file", file);

    setIsSubmitting(true);
    setError(null);
    try {
      await submissionsApi.create(form);
      notifyDataChanged("submissions");
      setIsDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "증빙을 제출하지 못했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isDone) {
    return (
      <SubmittedDialog
        title="증빙을 제출했습니다"
        description="심사 결과는 증빙 내역에서 확인할 수 있습니다."
      />
    );
  }

  return (
    <DialogFrame
      labelledBy="sub-new-title"
      describedBy="sub-new-desc"
      busy={isSubmitting}
      className="max-w-[640px]"
    >
      <DialogHeader
        titleId="sub-new-title"
        title="증빙 제출"
        descriptionId="sub-new-desc"
        description={`${year}학년도 평가 항목을 고르고 증빙 자료를 올려 주세요`}
      />
      {criteria.error ? <ErrorNotice onRetry={criteria.reload}>{criteria.error}</ErrorNotice> : null}
      {criteria.data && areas.length === 0 ? (
        <p className="font-body text-body-md text-on-surface-variant">
          {year}학년도에 등록된 평가 항목이 없습니다. 담당 선생님께 문의해 주세요.
        </p>
      ) : null}
      <form
        aria-busy={isSubmitting}
        onSubmit={handleSubmit}
        onChange={field.clear}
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
        <fieldset disabled={isSubmitting || !item} className="contents">
          <div className="grid grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <label htmlFor="sub-area" className="font-label text-label-md text-on-surface">
                영역
              </label>
              <select
                id="sub-area"
                value={area?.area_id ?? ""}
                onChange={(event) => selectItem(Number(event.target.value), null)}
                className={inputClass}
              >
                {criteria.isLoading ? <option value="">불러오는 중...</option> : null}
                {areas.map((entry) => (
                  <option key={entry.area_id} value={entry.area_id}>
                    {entry.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <label htmlFor="sub-item" className="font-label text-label-md text-on-surface">
                세부 항목
              </label>
              <select
                id="sub-item"
                value={item?.item_id ?? ""}
                onChange={(event) => {
                  if (area) selectItem(area.area_id, Number(event.target.value));
                }}
                className={inputClass}
              >
                {criteria.isLoading ? <option value="">불러오는 중...</option> : null}
                {area?.items.map((entry) => (
                  <option key={entry.item_id} value={entry.item_id}>
                    {entry.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {item ? (
            <div className="rounded-md bg-surface-container-low px-gutter-md py-gutter-sm flex items-start justify-between gap-gutter-sm">
              <p className="min-w-0 font-body text-body-sm text-on-surface text-pretty tabular-nums">
                최대 {item.max_score}점{rule ? ` · ${rule}` : ""}
              </p>
              <Badge
                tone={item.requires_evidence ? "warning" : "neutral"}
                size="sm"
                className="shrink-0"
              >
                {item.requires_evidence ? "자료 필수" : "자료 선택"}
              </Badge>
            </div>
          ) : null}
          {isFixedItem ? (
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="sub-fixed-score" className="font-label text-label-md text-on-surface">
                예상 인정 점수 (고정 배점)
              </label>
              <input
                id="sub-fixed-score"
                type="number"
                disabled
                value={fixedScore ?? item?.max_score ?? 0}
                className={`${inputClass} tabular-nums disabled:opacity-75`}
              />
            </div>
          ) : isLookupDropdown ? (
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="sub-achieved-value" className="font-label text-label-md text-on-surface">
                성취 등급·구간 선택
              </label>
              <select
                id="sub-achieved-value"
                required
                value={achievedValue}
                onChange={(event) => setAchievedValue(event.target.value)}
                className={inputClass}
              >
                <option value="">등급·구간을 선택하세요</option>
                {lookupOptions.map((opt) => (
                  <option key={opt.value} value={opt.label}>
                    {opt.displayText}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          <div className="grid md:grid-cols-3 gap-gutter-md">
            <div className="md:col-span-2 flex flex-col gap-gutter-xs">
              <label htmlFor="sub-title" className="font-label text-label-md text-on-surface">
                활동명 (필수)
              </label>
              <input
                id="sub-title"
                type="text"
                required
                maxLength={200}
                value={detail}
                onChange={(event) => setDetail(event.target.value)}
                placeholder="예: TOEIC 성적표 (2회차)"
                className={inputClass}
                {...field.invalidProps("sub-title")}
              />
              <FieldError problem={field.problem} id="sub-title" />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="sub-date" className="font-label text-label-md text-on-surface">
                활동일 (필수)
              </label>
              <input
                id="sub-date"
                type="date"
                required
                value={activityDate}
                onChange={(event) => setActivityDate(event.target.value)}
                className={`${inputClass} tabular-nums`}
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
                size="compact"
                label="md"
                disabled={aiLoading}
                onClick={() => void handleAiClassify()}
                className="gap-gutter-xs"
              >
                <Icon name="auto_awesome" className="text-[16px]" />
                {aiLoading ? "추천을 받는 중..." : "AI 항목 추천"}
              </Button>
            </div>
            <textarea
              id="sub-desc"
              rows={2}
              maxLength={10000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="활동 내용이나 특이사항을 적어 주세요"
              className={`${inputClass} resize-none`}
            />
            {aiResult ? (
              <div
                role="status"
                className="rounded-md bg-primary-soft/60 px-gutter-md py-gutter-sm flex flex-col gap-gutter-xs"
              >
                <span className="font-label text-label-md text-primary">
                  {aiResult.recommended_area_name
                    ? `AI 추천: ${aiResult.recommended_area_name}${
                        aiResult.recommended_item_name
                          ? ` › ${aiResult.recommended_item_name}`
                          : ""
                      }`
                    : "AI가 알맞은 항목을 찾지 못했습니다."}
                </span>
                {aiResult.reason ? (
                  <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                    {aiResult.reason}
                  </p>
                ) : null}
                <p className="font-body text-body-sm text-on-surface text-pretty">
                  {aiMatched
                    ? "추천한 항목으로 바꿨습니다. 맞는지 확인해 주세요."
                    : "선택한 영역과 항목은 바꾸지 않았습니다."}
                </p>
              </div>
            ) : null}
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="sub-file" className="font-label text-label-md text-on-surface">
              증빙 파일 {item?.requires_evidence ? "(파일이나 링크 중 하나 필수)" : "(선택)"}
            </label>
            <FilePicker
              id="sub-file"
              surface="lowest"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              file={file}
              onChange={setFile}
              placeholder="파일을 선택하세요"
              hint={uploadHint}
              errorId={field.errorIdOf("sub-file")}
            />
            <FieldError problem={field.problem} id="sub-file" />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="sub-link" className="font-label text-label-md text-on-surface">
              증빙 링크 (선택)
            </label>
            <input
              id="sub-link"
              type="url"
              maxLength={500}
              value={linkUrl}
              onChange={(event) => setLinkUrl(event.target.value)}
              placeholder="https://..."
              className={inputClass}
            />
          </div>
          {item && area ? (
            <div className="flex flex-col gap-gutter-xs">
              <label className="rounded-md bg-primary-soft/50 border border-primary/20 px-gutter-md py-gutter-sm flex items-start gap-gutter-sm cursor-pointer has-aria-invalid:border-error">
                <input
                  id="sub-confirm"
                  type="checkbox"
                  {...field.invalidProps("sub-confirm")}
                  checked={confirmedMatch}
                  onChange={(event) => setConfirmedMatch(event.target.checked)}
                  className="mt-0.5 rounded-xs border-outline-variant text-primary focus:ring-primary"
                />
                <span className="font-body text-body-sm text-on-surface">
                  올린 자료가 ‘{area.name} › {item.name}’에 맞는지 확인했습니다. (필수)
                </span>
              </label>
              <FieldError problem={field.problem} id="sub-confirm" />
            </div>
          ) : null}
        </fieldset>
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button
            size="md"
            pill
            type="submit"
            disabled={!item || isSubmitting}
            className="gap-gutter-sm"
          >
            <Icon name="upload_file" className="text-[18px]" />
            {isSubmitting ? "제출 중..." : "제출"}
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

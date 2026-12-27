"use client";

import { useEffect, useState } from "react";
import { mapCriteriaAreas, type CriteriaAreaModel } from "@/app/admin/criteria/areas";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import {
  criteriaApi,
  normalizeDate,
  submissionsApi,
  todayKstIso,
  useAcademicYear,
  useAuth,
} from "@/lib/api";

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

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!selectedItemId) {
      setError("세부 평가 항목을 선택하세요.");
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
                onChange={(event) => setSelectedItemId(Number(event.target.value))}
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
            <label htmlFor="sub-desc" className="font-label text-label-md text-on-surface">
              활동 설명 (선택)
            </label>
            <textarea
              id="sub-desc"
              rows={2}
              maxLength={10000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="활동 내용이나 특이사항을 입력하세요."
              className="w-full px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface resize-none focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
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
          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
              <Icon name="upload_file" className="text-[18px]" />
              {isSubmitting ? "제출 중..." : "제출"}
            </Button>
          </DialogFooter>
        </fieldset>
      </form>
    </DialogFrame>
  );
}

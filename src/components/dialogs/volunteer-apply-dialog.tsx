"use client";

import { useEffect, useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { ApiError, normalizeDate, todayKstIso, volunteerApi } from "@/lib/api";
import type {
  AssistantType,
  VolunteerCategory,
  VolunteerLocationType,
  VolunteerPlanView,
} from "@/lib/api/endpoints/volunteer";

export type VolunteerApplyDialogData = {
  mode?: "record" | "plan";
  onSaved?: () => void;
};

const ASSISTANT_LABELS: Record<AssistantType, string> = {
  MEAL: "급식 도우미",
  BROADCAST: "방송 도우미",
  LIBRARY: "도서 도우미",
  ENV: "환경 도우미",
};

const fieldClass =
  "w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20";

export default function VolunteerApplyDialog() {
  const { close } = useDialog();
  const data = useDialogData<VolunteerApplyDialogData>({});
  const [mode, setMode] = useState<"record" | "plan">(data.mode ?? "record");

  const [title, setTitle] = useState("");
  const [locationType, setLocationType] = useState<VolunteerLocationType>("OUTSCHOOL");
  const [category, setCategory] = useState<VolunteerCategory>("GENERAL");
  const [assistantType, setAssistantType] = useState<AssistantType>("LIBRARY");
  const [organization, setOrganization] = useState("");
  const [activityDate, setActivityDate] = useState(todayKstIso());
  const [endDate, setEndDate] = useState(todayKstIso());
  const [hours, setHours] = useState("2");
  const [content, setContent] = useState("");
  const [confirmationNumber, setConfirmationNumber] = useState("");
  const [planId, setPlanId] = useState("");
  const [isHoliday, setIsHoliday] = useState(false);
  const [hasNoClasses, setHasNoClasses] = useState(false);
  const [specialReason, setSpecialReason] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [approvedPlans, setApprovedPlans] = useState<VolunteerPlanView[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await volunteerApi.listPlans({ status: "APPROVED", size: 50 });
        if (!cancelled) {
          setApprovedPlans(Array.isArray(res.data?.items) ? res.data.items : []);
        }
      } catch {
        // 승인된 사전 계획서 목록 조회 실패는 포털 확인번호 입력을 막지 않는다.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  function handleLocationChange(next: VolunteerLocationType) {
    setLocationType(next);
    if (next === "OUTSCHOOL" && category === "ASSISTANT") {
      setCategory("GENERAL");
    }
  }

  function handleCategoryChange(next: VolunteerCategory) {
    setCategory(next);
    if (next === "ASSISTANT") {
      setLocationType("INSCHOOL");
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    setError(null);

    const trimmedTitle = title.trim();
    const trimmedOrg = organization.trim();
    const trimmedContent = content.trim();
    const parsedHours = Number(hours);
    const isoStart = normalizeDate(activityDate);
    const isoEnd = normalizeDate(endDate);

    if (!trimmedTitle || !trimmedOrg || !trimmedContent) {
      setError("활동명, 기관명, 활동 내용을 모두 입력해 주세요.");
      return;
    }
    if (!Number.isFinite(parsedHours) || parsedHours <= 0 || Math.round(parsedHours * 2) !== parsedHours * 2) {
      setError("시간은 0.5시간 단위의 양수로 입력해 주세요.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(isoStart)) {
      setError("활동일을 YYYY-MM-DD 형식으로 입력해 주세요.");
      return;
    }
    if (category === "ASSISTANT" && locationType !== "INSCHOOL") {
      setError("도우미 활동은 교내 봉사만 신청할 수 있습니다.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === "plan") {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(isoEnd) || isoEnd < isoStart) {
          setError("종료일은 시작일 이후 YYYY-MM-DD 형식으로 입력해 주세요.");
          setIsSubmitting(false);
          return;
        }
        const form = new FormData();
        form.append("title", trimmedTitle);
        form.append("location_type", locationType);
        form.append("category", category);
        form.append("organization", trimmedOrg);
        form.append("start_date", isoStart);
        form.append("end_date", isoEnd);
        form.append("estimated_hours", String(parsedHours));
        form.append("is_holiday", String(isHoliday));
        form.append("has_no_classes", String(hasNoClasses));
        if (specialReason.trim()) form.append("special_reason", specialReason.trim());
        form.append("plan_content", trimmedContent);
        if (file) form.append("file", file);
        await volunteerApi.createPlan(form);
      } else {
        if (!planId && !confirmationNumber.trim()) {
          setError("포털 확인번호를 입력하거나 승인된 사전 계획서를 선택해 주세요.");
          setIsSubmitting(false);
          return;
        }
        if (!file) {
          setError("봉사활동 확인서 파일을 첨부해 주세요.");
          setIsSubmitting(false);
          return;
        }
        const form = new FormData();
        if (planId) form.append("plan_id", planId);
        form.append("title", trimmedTitle);
        form.append("location_type", locationType);
        form.append("category", category);
        if (category === "ASSISTANT") form.append("assistant_type", assistantType);
        form.append("organization", trimmedOrg);
        form.append("activity_date", isoStart);
        form.append("applied_hours", String(parsedHours));
        form.append("is_holiday", String(isHoliday));
        form.append("has_no_classes", String(hasNoClasses));
        if (specialReason.trim()) form.append("special_reason", specialReason.trim());
        form.append("activity_content", trimmedContent);
        if (confirmationNumber.trim()) form.append("confirmation_number", confirmationNumber.trim());
        form.append("file", file);
        await volunteerApi.createRecord(form);
      }
      data.onSaved?.();
      close();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "봉사활동 신청 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="vol-apply-title"
      describedBy="vol-apply-desc"
      className="max-w-[640px]"
    >
      <DialogHeader
        titleId="vol-apply-title"
        title={mode === "plan" ? "사전 계획서 신청 (비포털)" : "봉사활동 실적 신청"}
        descriptionId="vol-apply-desc"
        description={
          mode === "plan"
            ? "비포털 개인 봉사활동을 시작하기 전에 사전 계획서를 제출합니다"
            : "확인서와 함께 봉사활동 실적을 제출합니다"
        }
      />
      <form
        aria-busy={isSubmitting}
        onSubmit={(event) => void handleSubmit(event)}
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
        <fieldset disabled={isSubmitting} className="contents">
          <SegmentedControl
            label="신청 방식"
            defaultIndex={mode === "plan" ? 1 : 0}
            items={[{ label: "포털/실적 신청" }, { label: "비포털 사전 계획서" }]}
            onChange={(index) => {
              setMode(index === 1 ? "plan" : "record");
              setError(null);
            }}
          />
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="vol-name" className="font-label text-label-md text-on-surface">
              활동명 (필수)
            </label>
            <input
              id="vol-name"
              type="text"
              required
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="예: 지역 아동센터 코딩 교육 멘토링"
              className={fieldClass}
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="vol-scope" className="font-label text-label-md text-on-surface">
                장소 구분
              </label>
              <select
                id="vol-scope"
                value={locationType}
                onChange={(event) =>
                  handleLocationChange(event.target.value as VolunteerLocationType)
                }
                className={fieldClass}
              >
                <option value="INSCHOOL">교내 (INSCHOOL)</option>
                <option value="OUTSCHOOL" disabled={category === "ASSISTANT"}>
                  교외 (OUTSCHOOL)
                </option>
              </select>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="vol-category" className="font-label text-label-md text-on-surface">
                활동 유형
              </label>
              <select
                id="vol-category"
                value={category}
                onChange={(event) =>
                  handleCategoryChange(event.target.value as VolunteerCategory)
                }
                className={fieldClass}
              >
                <option value="GENERAL">일반 봉사</option>
                <option value="ASSISTANT">교내 도우미</option>
              </select>
            </div>
            {category === "ASSISTANT" && mode === "record" ? (
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="vol-assistant-type"
                  className="font-label text-label-md text-on-surface"
                >
                  도우미 구분
                </label>
                <select
                  id="vol-assistant-type"
                  value={assistantType}
                  onChange={(event) => setAssistantType(event.target.value as AssistantType)}
                  className={fieldClass}
                >
                  {(Object.keys(ASSISTANT_LABELS) as AssistantType[]).map((key) => (
                    <option key={key} value={key}>
                      {ASSISTANT_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="vol-org" className="font-label text-label-md text-on-surface">
                  기관명 (필수)
                </label>
                <input
                  id="vol-org"
                  type="text"
                  required
                  value={organization}
                  onChange={(event) => setOrganization(event.target.value)}
                  placeholder="예: 부산강서지역아동센터"
                  className={fieldClass}
                />
              </div>
            )}
          </div>
          {category === "ASSISTANT" && mode === "record" ? (
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="vol-org-assistant" className="font-label text-label-md text-on-surface">
                기관명 (필수)
              </label>
              <input
                id="vol-org-assistant"
                type="text"
                required
                value={organization}
                onChange={(event) => setOrganization(event.target.value)}
                placeholder="예: 부산소프트웨어마이스터고"
                className={fieldClass}
              />
            </div>
          ) : null}
          <div className={mode === "plan" ? "grid grid-cols-3 gap-gutter-md" : "grid grid-cols-2 gap-gutter-md"}>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="vol-date" className="font-label text-label-md text-on-surface">
                {mode === "plan" ? "시작일 (필수)" : "활동일 (필수)"}
              </label>
              <input
                id="vol-date"
                type="text"
                required
                placeholder="YYYY-MM-DD"
                value={activityDate}
                onChange={(event) => setActivityDate(event.target.value)}
                onBlur={() => setActivityDate((current) => normalizeDate(current))}
                className={`${fieldClass} tabular-nums`}
              />
            </div>
            {mode === "plan" ? (
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="vol-end-date" className="font-label text-label-md text-on-surface">
                  종료일 (필수)
                </label>
                <input
                  id="vol-end-date"
                  type="text"
                  required
                  placeholder="YYYY-MM-DD"
                  value={endDate}
                  onChange={(event) => setEndDate(event.target.value)}
                  onBlur={() => setEndDate((current) => normalizeDate(current))}
                  className={`${fieldClass} tabular-nums`}
                />
              </div>
            ) : null}
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="vol-hours" className="font-label text-label-md text-on-surface">
                {mode === "plan" ? "예정 시간" : "신청 시간"}
              </label>
              <input
                id="vol-hours"
                type="number"
                step="0.5"
                min="0.5"
                max="999.5"
                required
                value={hours}
                onChange={(event) => setHours(event.target.value)}
                className={`${fieldClass} font-title text-title-md tabular-nums`}
              />
            </div>
          </div>
          {mode === "record" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="vol-confirm-no" className="font-label text-label-md text-on-surface">
                  확인번호 (1365/VMS 등)
                </label>
                <input
                  id="vol-confirm-no"
                  type="text"
                  value={confirmationNumber}
                  onChange={(event) => setConfirmationNumber(event.target.value)}
                  placeholder="비포털인 경우 아래 계획서 선택"
                  className={`${fieldClass} tabular-nums`}
                />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="vol-plan-id" className="font-label text-label-md text-on-surface">
                  승인된 사전 계획서
                </label>
                <select
                  id="vol-plan-id"
                  value={planId}
                  onChange={(event) => setPlanId(event.target.value)}
                  className={fieldClass}
                >
                  <option value="">선택 안 함 (포털 확인번호 사용)</option>
                  {approvedPlans.map((plan) => (
                    <option key={plan.plan_id} value={String(plan.plan_id)}>
                      #{plan.plan_id} {plan.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : null}
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="vol-content" className="font-label text-label-md text-on-surface">
              활동 내용 (필수)
            </label>
            <textarea
              id="vol-content"
              required
              rows={2}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="수행할(한) 봉사활동 내용을 구체적으로 작성해 주세요"
              className="w-full px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
            />
          </div>
          <div className="flex flex-wrap items-center gap-gutter-md">
            <label className="inline-flex items-center gap-gutter-xs font-body text-body-sm text-on-surface cursor-pointer">
              <input
                type="checkbox"
                checked={isHoliday}
                onChange={(event) => setIsHoliday(event.target.checked)}
              />
              휴일/주말 활동
            </label>
            <label className="inline-flex items-center gap-gutter-xs font-body text-body-sm text-on-surface cursor-pointer">
              <input
                type="checkbox"
                checked={hasNoClasses}
                onChange={(event) => setHasNoClasses(event.target.checked)}
              />
              수업 없는 날(재량휴업 등)
            </label>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="vol-special" className="font-label text-label-md text-on-surface">
                예외 사유 (선택)
              </label>
              <input
                id="vol-special"
                type="text"
                value={specialReason}
                onChange={(event) => setSpecialReason(event.target.value)}
                placeholder="평일 2시간 초과 시 사유 입력"
                className={fieldClass}
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="vol-file" className="font-label text-label-md text-on-surface">
                증빙 파일{mode === "record" ? " (필수)" : " (선택)"}
              </label>
              <input
                id="vol-file"
                type="file"
                required={mode === "record"}
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                className="w-full min-h-11 px-gutter-sm py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface file:mr-gutter-sm file:rounded-sm file:border-0 file:bg-primary-soft file:px-gutter-sm file:py-1 file:text-primary"
              />
            </div>
          </div>
          <div className="rounded-md bg-tertiary-container/60 text-on-tertiary-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
            <Icon name="info" className="text-[18px] shrink-0 mt-0.5" />
            <p className="font-body text-body-sm text-pretty tabular-nums">
              평일 2h(사유서 최대 8h) · 휴일 8h · 교내 도우미 학기 20h · 날짜는 YYYY-MM-DD 형식
            </p>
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
            <Icon name="volunteer_activism" className="text-[18px]" />
            {isSubmitting ? "제출 중..." : mode === "plan" ? "계획서 제출" : "신청"}
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

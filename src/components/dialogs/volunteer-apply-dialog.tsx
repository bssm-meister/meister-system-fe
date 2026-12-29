"use client";

import { useState } from "react";
import { formatHours } from "@/lib/certification";
import { ErrorNotice } from "@/components/ui/error-notice";
import { SubmittedDialog } from "@/components/dialogs/submitted-dialog";
import { uploadHint, uploadSizeError } from "@/lib/upload-limit";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";
import { planPeriod } from "@/app/student/volunteer/volunteer-activity";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { FieldError, useFieldProblem } from "@/components/ui/field-error";
import { FilePicker } from "@/components/ui/file-picker";
import { Icon } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { ApiError, fetchAllPages, todayKstIso, useAcademicYear, volunteerApi } from "@/lib/api";
import type {
  AssistantType,
  VolunteerCategory,
  VolunteerLocationType,
} from "@/lib/api/endpoints/volunteer";
import { notifyDataChanged } from "@/lib/data-events";

export type VolunteerApplyDialogData = { mode?: "record" | "plan" };

const ASSISTANT_LABELS: Record<AssistantType, string> = {
  MEAL: "급식 도우미",
  BROADCAST: "방송 도우미",
  LIBRARY: "도서 도우미",
  ENV: "환경 도우미",
};

const fieldClass =
  "w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 aria-invalid:border-error";

export default function VolunteerApplyDialog() {
  const data = useDialogData<VolunteerApplyDialogData>({});
  const { year } = useAcademicYear();
  const [mode, setMode] = useState<"record" | "plan">(data.mode ?? "record");
  const criteria = useKeyedLoad(String(year), () => volunteerApi.getCriteria({ year })).data;
  const approvedPlans = useKeyedLoad("approved", () =>
    fetchAllPages(
      async (page, size) =>
        (await volunteerApi.listPlans({ status: "APPROVED", page, size })).data,
      { key: (plan) => plan.plan_id },
    ),
  );

  const [title, setTitle] = useState("");
  const [locationType, setLocationType] = useState<VolunteerLocationType>("OUTSCHOOL");
  const [category, setCategory] = useState<VolunteerCategory>("GENERAL");
  const [assistantType, setAssistantType] = useState<AssistantType>("LIBRARY");
  const [organization, setOrganization] = useState("");
  const [activityDate, setActivityDate] = useState(todayKstIso());
  const [endDate, setEndDate] = useState(todayKstIso());
  const [hours, setHours] = useState("");
  const [content, setContent] = useState("");
  const [confirmationNumber, setConfirmationNumber] = useState("");
  const [planId, setPlanId] = useState("");
  const [isHoliday, setIsHoliday] = useState(false);
  const [hasNoClasses, setHasNoClasses] = useState(false);
  const [specialReason, setSpecialReason] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const field = useFieldProblem();
  // 도우미 구분 칸이 나타나면 기관명은 다음 줄로 내려간다.
  const orgId = category === "ASSISTANT" && mode === "record" ? "vol-org-assistant" : "vol-org";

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

    const trimmedTitle = title.trim();
    const trimmedOrg = organization.trim();
    const trimmedContent = content.trim();
    const sizeError = uploadSizeError(file);
    if (!trimmedTitle) {
      field.report({ id: "vol-name", message: "활동명을 입력해 주세요." });
      return;
    }
    if (!trimmedOrg) {
      field.report({ id: orgId, message: "기관명을 입력해 주세요." });
      return;
    }
    if (mode === "plan" && endDate < activityDate) {
      field.report({
        id: "vol-end-date",
        message: "종료일은 시작일과 같거나 그 뒤여야 합니다.",
      });
      return;
    }
    if (mode === "record" && !planId && !confirmationNumber.trim()) {
      field.report({
        id: "vol-confirm-no",
        message:
          "확인번호를 적거나 승인된 사전 계획서를 골라 주세요. 둘 중 하나는 꼭 있어야 합니다.",
      });
      return;
    }
    if (!trimmedContent) {
      field.report({ id: "vol-content", message: "활동 내용을 입력해 주세요." });
      return;
    }
    if (mode === "record" && !file) {
      field.report({ id: "vol-file", message: "봉사활동 확인서 파일을 골라 주세요." });
      return;
    }
    if (sizeError) {
      field.report({ id: "vol-file", message: sizeError });
      return;
    }

    const form = new FormData();
    form.append("title", trimmedTitle);
    form.append("location_type", locationType);
    form.append("category", category);
    form.append("organization", trimmedOrg);
    form.append("is_holiday", String(isHoliday));
    form.append("has_no_classes", String(hasNoClasses));
    if (specialReason.trim()) form.append("special_reason", specialReason.trim());
    if (file) form.append("file", file);
    if (mode === "plan") {
      form.append("start_date", activityDate);
      form.append("end_date", endDate);
      form.append("estimated_hours", String(Number(hours)));
      form.append("plan_content", trimmedContent);
    } else {
      if (planId) form.append("plan_id", planId);
      if (category === "ASSISTANT") form.append("assistant_type", assistantType);
      if (confirmationNumber.trim()) form.append("confirmation_number", confirmationNumber.trim());
      form.append("activity_date", activityDate);
      form.append("applied_hours", String(Number(hours)));
      form.append("activity_content", trimmedContent);
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await (mode === "plan" ? volunteerApi.createPlan(form) : volunteerApi.createRecord(form));
      notifyDataChanged("volunteer");
      setIsDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "신청을 접수하지 못했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isDone) {
    return (
      <SubmittedDialog
        title={mode === "plan" ? "사전 계획서를 신청했습니다" : "봉사활동을 신청했습니다"}
        description="선생님이 승인했는지는 봉사시간 화면에서 확인할 수 있습니다."
      />
    );
  }

  return (
    <DialogFrame
      labelledBy="vol-apply-title"
      describedBy="vol-apply-desc"
      busy={isSubmitting}
      className="max-w-[640px]"
    >
      <DialogHeader
        titleId="vol-apply-title"
        title={mode === "plan" ? "사전 계획서 신청" : "봉사활동 신청"}
        descriptionId="vol-apply-desc"
        description={
          mode === "plan"
            ? "1365·VMS 확인번호가 없는 봉사활동은 시작하기 전에 계획서를 냅니다"
            : "이미 마친 봉사활동을 확인서와 함께 올립니다"
        }
      />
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
        <fieldset disabled={isSubmitting} className="contents">
          <SegmentedControl
            label="신청 방식"
            defaultIndex={mode === "plan" ? 1 : 0}
            items={[{ label: "봉사활동 신청" }, { label: "사전 계획서" }]}
            onChange={(index) => {
              setMode(index === 1 ? "plan" : "record");
              field.clear();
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
              {...field.invalidProps("vol-name")}
            />
            <FieldError problem={field.problem} id="vol-name" />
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
                <option value="INSCHOOL">교내</option>
                <option value="OUTSCHOOL">교외</option>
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
                  {...field.invalidProps("vol-org")}
                />
                <FieldError problem={field.problem} id="vol-org" />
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
                {...field.invalidProps("vol-org-assistant")}
              />
              <FieldError problem={field.problem} id="vol-org-assistant" />
            </div>
          ) : null}
          <div className={mode === "plan" ? "grid grid-cols-2 md:grid-cols-3 gap-gutter-md" : "grid grid-cols-2 gap-gutter-md"}>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="vol-date" className="font-label text-label-md text-on-surface">
                {mode === "plan" ? "시작일 (필수)" : "활동일 (필수)"}
              </label>
              <input
                id="vol-date"
                type="date"
                required
                value={activityDate}
                onChange={(event) => setActivityDate(event.target.value)}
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
                  type="date"
                  required
                  min={activityDate}
                  value={endDate}
                  onChange={(event) => setEndDate(event.target.value)}
                  className={`${fieldClass} tabular-nums`}
                  {...field.invalidProps("vol-end-date")}
                />
                <FieldError problem={field.problem} id="vol-end-date" />
              </div>
            ) : null}
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="vol-hours" className="font-label text-label-md text-on-surface">
                {mode === "plan" ? "예정 시간 (필수)" : "신청 시간 (필수)"}
              </label>
              <input
                id="vol-hours"
                type="number"
                inputMode="decimal"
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
                  확인번호 (1365·VMS 등, 계획서가 없으면 필수)
                </label>
                <input
                  id="vol-confirm-no"
                  type="text"
                  value={confirmationNumber}
                  onChange={(event) => setConfirmationNumber(event.target.value)}
                  placeholder="없으면 사전 계획서를 선택하세요"
                  className={`${fieldClass} tabular-nums`}
                  {...field.invalidProps("vol-confirm-no")}
                />
                <FieldError problem={field.problem} id="vol-confirm-no" />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="vol-plan-id" className="font-label text-label-md text-on-surface">
                  승인된 사전 계획서 (확인번호가 없으면 필수)
                </label>
                <select
                  id="vol-plan-id"
                  value={planId}
                  onChange={(event) => setPlanId(event.target.value)}
                  className={fieldClass}
                >
                  <option value="">
                    {approvedPlans.isLoading
                      ? "불러오는 중..."
                      : approvedPlans.data?.items.length === 0
                        ? "승인된 계획서가 없습니다"
                        : "선택 안 함"}
                  </option>
                  {approvedPlans.data?.items.map((plan) => (
                    <option key={plan.plan_id} value={plan.plan_id}>
                      {plan.title} ({planPeriod(plan)})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : null}
          {mode === "record" && approvedPlans.error ? (
            <ErrorNotice onRetry={approvedPlans.reload}>{approvedPlans.error}</ErrorNotice>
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
              placeholder={
                mode === "plan"
                  ? "무엇을 할 계획인지 구체적으로 적어 주세요"
                  : "어떤 활동을 했는지 구체적으로 적어 주세요"
              }
              className="w-full px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 aria-invalid:border-error resize-none"
              {...field.invalidProps("vol-content")}
            />
            <FieldError problem={field.problem} id="vol-content" />
          </div>
          <div className="flex flex-wrap items-center gap-gutter-md">
            <label className="inline-flex items-center gap-gutter-xs font-body text-body-sm text-on-surface cursor-pointer">
              <input
                type="checkbox"
                checked={isHoliday}
                onChange={(event) => setIsHoliday(event.target.checked)}
                className="rounded-xs border-outline-variant text-primary focus:ring-primary"
              />
              주말·공휴일 활동
            </label>
            <label className="inline-flex items-center gap-gutter-xs font-body text-body-sm text-on-surface cursor-pointer">
              <input
                type="checkbox"
                checked={hasNoClasses}
                onChange={(event) => setHasNoClasses(event.target.checked)}
                className="rounded-xs border-outline-variant text-primary focus:ring-primary"
              />
              수업 없는 날 (재량휴업 등)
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
                placeholder="하루 인정 시간을 넘긴 까닭"
                className={fieldClass}
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="vol-file" className="font-label text-label-md text-on-surface">
                {mode === "record" ? "봉사활동 확인서 (필수)" : "첨부 파일 (선택)"}
              </label>
              <FilePicker
                id="vol-file"
                accept=".pdf,.jpg,.jpeg,.png"
                file={file}
                onChange={setFile}
                placeholder="파일을 선택하세요"
                hint={uploadHint}
                errorId={field.errorIdOf("vol-file")}
              />
              <FieldError problem={field.problem} id="vol-file" />
            </div>
          </div>
          {criteria ? (
            <p className="font-body text-body-sm text-on-surface-variant text-pretty tabular-nums">
              평일은 하루 {formatHours(criteria.weekday_daily_cap_hours)}(예외 사유가 있으면{" "}
              {formatHours(criteria.weekday_max_special_cap_hours)}), 휴일은 하루{" "}
              {formatHours(criteria.holiday_daily_cap_hours)}, 교내 도우미는 한 학기{" "}
              {formatHours(criteria.assistant_semester_cap_hours)}까지 인정됩니다.
            </p>
          ) : null}
        </fieldset>
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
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
            {isSubmitting ? "제출 중..." : mode === "plan" ? "계획서 신청" : "신청"}
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

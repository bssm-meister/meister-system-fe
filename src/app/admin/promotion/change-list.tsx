"use client";

import { useState } from "react";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { PageTitle } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FilePicker } from "@/components/ui/file-picker";
import { Card, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { EmptyCard, ListCard } from "@/components/ui/list-card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { EmptyRow } from "@/components/ui/table-rows";
import { adminApi, ApiError, tasksApi, useAcademicYear, type TaskInfo } from "@/lib/api";
import type { PromotionPreview, PromotionPreviewStudent } from "@/lib/api/endpoints/admin";
import type { ConnectedAssignmentsResult } from "@/lib/api/endpoints/promotions";
import { cn } from "@/lib/cn";
import { describePromotionStatus, formatClassLabel } from "./changes";
import { ConnectedPromotionEditor } from "./connected-promotion-editor";
import { savePromotionDraft } from "./promotion-draft";
import { PromotionSteps, type PromotionStep } from "./promotion-steps";

/** 올린 명단 하나와 그 명단의 미리보기. 확정은 항상 여기 있는 명단으로만 한다. */
type Roster = {
  token: string;
  fileName: string;
  parsedCount: number;
  /** 미리보기를 불러오지 못했으면 null */
  preview: PromotionPreview | null;
};

type Outcome =
  | { state: "running"; taskId: string }
  | { state: "done"; summary: string }
  | { state: "failed" };

const columns = ["이름", "현재 학적", "새 반편성", "상태", "보관 만료일"];
const cellClass = "px-gutter-md py-gutter-sm whitespace-nowrap";
const headClass = cn(cellClass, "font-label text-label-md text-on-surface-variant");

export function ChangeList() {
  const { year } = useAcademicYear();
  // 학년도가 바뀌면 올려 둔 명단과 미리보기는 다른 해의 것이 되므로 처음부터 다시 시작한다.
  return <PromotionFlow key={year} sourceYear={year} />;
}

function PromotionFlow({ sourceYear }: { sourceYear: number }) {
  const { open } = useDialog();
  const { years, isLoading: loadingYears, refreshYears } = useAcademicYear();
  const targetYear = sourceYear + 1;
  const hasTargetYear = years.includes(targetYear);

  const [step, setStep] = useState(hasTargetYear ? 1 : 0);
  const [inputMode, setInputMode] = useState<"connected" | "excel">("connected");
  const [rosterFile, setRosterFile] = useState<File | null>(null);
  const [roster, setRoster] = useState<Roster | null>(null);
  const [onlyNeedsReview, setOnlyNeedsReview] = useState(false);
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const preview = roster?.preview ?? null;
  const needsReviewCount = preview?.promotions.filter((student) => student.needs_review).length ?? 0;
  const unmatchedCount = preview?.unmatched_count ?? 0;
  /** 확정을 시작했으면 명단을 바꾸거나 다시 확정할 수 없다 */
  const isLocked = outcome?.state === "running" || outcome?.state === "done";

  const steps: PromotionStep[] = [
    { label: "학년도 준비", done: hasTargetYear },
    {
      label: "반편성 명단",
      done: preview !== null,
      blockedBy: hasTargetYear ? null : `${targetYear}학년도가 먼저 필요합니다`,
    },
    {
      label: "변동자 검수",
      done: preview !== null && needsReviewCount === 0 && unmatchedCount === 0,
      blockedBy: preview ? null : "명단을 올리면 열립니다",
    },
    {
      label: "확정",
      done: outcome?.state === "done",
      blockedBy: preview ? null : "명단을 올리면 열립니다",
    },
  ];
  // 미리보기를 다시 불러오지 못하면 검수·확정 단계가 닫히므로 명단 단계로 돌아간다.
  const currentStep = steps[step].blockedBy ? (hasTargetYear ? 1 : 0) : step;

  async function fetchPreview(token: string): Promise<boolean> {
    setConfirmChecked(false);
    try {
      const next = await adminApi.previewPromotion({
        target_year: targetYear,
        roster_token: token,
      });
      setRoster((prev) => (prev?.token === token ? { ...prev, preview: next } : prev));
      return true;
    } catch (err) {
      setRoster((prev) => (prev?.token === token ? { ...prev, preview: null } : prev));
      const reason = err instanceof ApiError ? err.message : "잠시 후 다시 시도해 주세요.";
      setError(`명단 미리보기를 불러오지 못했습니다. ${reason}`);
      return false;
    }
  }

  function changeFile(file: File | null) {
    setRosterFile(file);
    setRoster(null);
    setConfirmChecked(false);
    setOnlyNeedsReview(false);
    setOutcome(null);
    setError(null);
  }

  async function downloadTemplate() {
    setError(null);
    try {
      const url = URL.createObjectURL(await adminApi.downloadPromotionRosterTemplate());
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "promotion_roster_template.xlsx";
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "반편성 양식을 내려받지 못했습니다.");
    }
  }

  async function handleUpload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!rosterFile || isBusy) return;
    setIsBusy(true);
    setError(null);
    setRoster(null);
    setOutcome(null);
    try {
      const uploaded = await adminApi.uploadPromotionAssignments(rosterFile, targetYear);
      setRoster({
        token: uploaded.roster_token,
        fileName: rosterFile.name,
        parsedCount: uploaded.parsed_students_count,
        preview: null,
      });
      if (await fetchPreview(uploaded.roster_token)) setStep(2);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "반편성 명단을 올리지 못했습니다.");
    } finally {
      setIsBusy(false);
    }
  }

  async function handleConnectedSubmitted(uploaded: ConnectedAssignmentsResult) {
    setIsBusy(true);
    setError(null);
    setOutcome(null);
    setRoster({
      token: uploaded.roster_token,
      fileName: `${targetYear}학년도 연속 연결 입력`,
      parsedCount: uploaded.parsed_students_count,
      preview: null,
    });
    try {
      if (await fetchPreview(uploaded.roster_token)) setStep(2);
    } finally {
      setIsBusy(false);
    }
  }

  async function reloadPreview() {
    if (!roster) return;
    setIsBusy(true);
    setError(null);
    await fetchPreview(roster.token);
    setIsBusy(false);
  }

  function reviewStudent(student: PromotionPreviewStudent) {
    if (!student.student_id || !roster) return;
    open("promotion-detail", {
      data: {
        studentId: student.student_id,
        rosterToken: roster.token,
        name: student.name,
        previousClass: formatClassLabel(student.current_grade, student.current_class),
        nextClass: formatClassLabel(student.new_grade, student.new_class, student.new_number),
        newGrade: student.new_grade,
        newClass: student.new_class,
        newNumber: student.new_number,
        status: student.status,
        needsReview: student.needs_review,
        onSaved: () => void reloadPreview(),
      },
    });
  }

  async function handleConfirm() {
    if (!roster?.preview || !confirmChecked || isBusy || isLocked) return;
    setIsBusy(true);
    setError(null);
    try {
      const res = await adminApi.confirmPromotion({
        target_year: targetYear,
        roster_token: roster.token,
      });
      savePromotionDraft(targetYear, []);
      setOutcome({
        state: "done",
        summary: `${res.target_year}학년도 진급을 확정했습니다. 진급 ${res.promoted_count}명 · 졸업 ${res.graduated_count}명`,
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "진급을 확정하지 못했습니다.");
    } finally {
      setIsBusy(false);
    }
  }

  function showProgress(taskId: string) {
    open("batch-progress", {
      data: {
        taskId,
        title: `${targetYear}학년도 진급 확정`,
        unit: "명",
        onComplete: (info: TaskInfo) => {
          if (info.status !== "FAILED") savePromotionDraft(targetYear, []);
          setOutcome(
            info.status === "FAILED"
              ? { state: "failed" }
              : {
                  state: "done",
                  summary: `${targetYear}학년도 진급 확정 작업이 끝났습니다. 처리 ${info.processed_items}명${info.error_count > 0 ? ` · 오류 ${info.error_count}건은 확인이 필요합니다.` : ""}`,
                },
          );
        },
      },
    });
  }

  async function handleConfirmInBackground() {
    if (!roster?.preview || !confirmChecked || isBusy || isLocked) return;
    setIsBusy(true);
    setError(null);
    try {
      const task = await tasksApi.create({
        task_type: "ANNUAL_PROMOTION",
        payload: { target_year: targetYear, roster_token: roster.token },
      });
      setOutcome({ state: "running", taskId: task.task_id });
      showProgress(task.task_id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "진급 확정 작업을 시작하지 못했습니다.");
    } finally {
      setIsBusy(false);
    }
  }

  const visibleStudents =
    preview?.promotions.filter((student) => !onlyNeedsReview || student.needs_review) ?? [];
  const emptyMessage = onlyNeedsReview
    ? "검수가 필요한 학생이 없습니다."
    : "명단에 표시할 학생이 없습니다.";

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm lg:gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <PageTitle>진급·졸업</PageTitle>
          <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
            {sourceYear}학년도 학생을 {targetYear}학년도로 올립니다.
          </p>
        </div>
        <Button variant="secondary" size="compact" dialog="graduate-cleanup" smallOnMobile>
          <Icon name="inventory_2" className="text-[16px] lg:text-[18px] text-primary" />
          졸업생 보관·정리
        </Button>
      </div>

      <PromotionSteps steps={steps} current={currentStep} onSelect={setStep} />

      {error ? (
        <div
          role="alert"
          className="rounded-md bg-error-container px-gutter-md py-gutter-sm text-error font-body text-body-sm"
        >
          {error}
        </div>
      ) : null}

      {currentStep === 0 ? (
        <Card aria-label="학년도 준비" className="gap-gutter-md">
          <CardHeader title={`${targetYear}학년도 준비`} />
          <p className="font-body text-body-md text-on-surface-variant text-pretty">
            {hasTargetYear
              ? `${targetYear}학년도가 이미 있습니다. 반편성 명단을 올리세요.`
              : `${targetYear}학년도가 아직 없습니다. ${sourceYear}학년도 인증 기준을 가져와 만드세요.`}
          </p>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            {hasTargetYear ? (
              <Button onClick={() => setStep(1)}>다음: 반편성 명단</Button>
            ) : (
              <>
                <Button
                  onClick={() =>
                    open("year-create", {
                      data: { sourceYear, targetYear, onSaved: () => setStep(1) },
                    })
                  }
                >
                  {targetYear}학년도 만들기
                </Button>
                <Button
                  variant="text"
                  disabled={loadingYears}
                  onClick={() => void refreshYears()}
                >
                  {loadingYears ? "확인하는 중..." : "다시 확인"}
                </Button>
              </>
            )}
          </div>
        </Card>
      ) : null}

      <Card
        aria-label="반편성 명단"
        className={cn("gap-gutter-md", currentStep !== 1 && "hidden")}
      >
          <CardHeader title={`${targetYear}학년도 반편성 명단 입력`}>
            {inputMode === "excel" ? (
              <Button
                variant="secondary"
                size="compact"
                onClick={() => void downloadTemplate()}
                className="gap-gutter-xs shrink-0"
              >
                <Icon name="download" className="text-[18px]" />
                양식 받기
              </Button>
            ) : null}
          </CardHeader>
          <SegmentedControl
            label="반편성 입력 방식"
            defaultIndex={inputMode === "connected" ? 0 : 1}
            items={[{ label: "연속 연결 입력" }, { label: "엑셀 업로드" }]}
            onChange={(index) => {
              setError(null);
              setInputMode(index === 0 ? "connected" : "excel");
            }}
          />
          {/* 엑셀 쪽을 보고 와도 고르던 학년·반과 입력이 남도록 숨기기만 한다. */}
          <div className={cn(inputMode !== "connected" && "hidden")}>
            <ConnectedPromotionEditor
              sourceYear={sourceYear}
              targetYear={targetYear}
              disabled={isBusy || isLocked}
              onSubmitted={handleConnectedSubmitted}
            />
          </div>
          {inputMode === "connected" ? (
            <>
              {roster && !preview && !isBusy ? (
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
                    {roster.fileName}에서 학생 {roster.parsedCount}명을 처리했지만 아직 미리보기를
                    확인하지 못했습니다.
                  </p>
                  <Button variant="secondary" size="compact" onClick={() => void reloadPreview()}>
                    미리보기 다시 불러오기
                  </Button>
                </div>
              ) : null}
              {preview ? (
                <div className="flex justify-end">
                  <Button variant="secondary" onClick={() => setStep(2)}>
                    다음: 변동자 검수
                  </Button>
                </div>
              ) : null}
            </>
          ) : (
            <>
              <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                이름, 학번(또는 현재학년·현재반·현재번호), 학년, 반, 번호 열은 꼭 있어야 하고
                이메일·학과 열은 없어도 됩니다. 이메일 열이 있으면 보조 매칭에 사용하며, 포트폴리오
                명렬표를 올리면 민감한 정보가 든 열은 읽지 않습니다.
              </p>
              <form onSubmit={(e) => void handleUpload(e)} className="flex flex-col gap-gutter-md">
                <div className="flex flex-col gap-gutter-sm">
                  <label htmlFor="roster-file" className="font-label text-label-md text-on-surface">
                    반편성 엑셀 파일
                  </label>
                  <FilePicker
                    id="roster-file"
                    accept=".xlsx"
                    file={rosterFile}
                    onChange={changeFile}
                    disabled={isBusy || isLocked}
                    placeholder="반편성 명단을 선택하세요"
                    hint="엑셀(.xlsx) · 최대 50MB"
                  />
                </div>
                {isLocked ? (
                  <p className="font-body text-body-sm text-on-surface-variant">
                    이미 확정을 시작해 명단을 바꿀 수 없습니다.
                  </p>
                ) : roster && !preview && !isBusy ? (
                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
                      {roster.fileName}에서 학생 {roster.parsedCount}명을 읽었지만 아직 미리보기를
                      확인하지 못했습니다.
                    </p>
                    <Button variant="secondary" size="compact" onClick={() => void reloadPreview()}>
                      미리보기 다시 불러오기
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <Button
                      type="submit"
                      variant={preview ? "secondary" : "primary"}
                      disabled={isBusy || !rosterFile}
                    >
                      {isBusy ? "명단을 확인하는 중..." : preview ? "다시 올리기" : "올리고 미리보기"}
                    </Button>
                    {preview ? <Button onClick={() => setStep(2)}>다음: 변동자 검수</Button> : null}
                  </div>
                )}
              </form>
            </>
          )}
        </Card>

      {currentStep === 2 && roster && preview ? (
        <section aria-label="학적 변동자 검수" className="flex flex-col gap-gutter-md">
          <p className="font-body text-body-sm text-on-surface-variant break-all tabular-nums">
            명단: {roster.fileName} · 읽은 학생 {roster.parsedCount}명
          </p>
          <div className="flex flex-wrap items-center gap-gutter-xs lg:gap-gutter-sm tabular-nums">
            <Badge tone="pending">전체 {preview.total_students}</Badge>
            <Badge tone="success">정상 진급 {preview.normal_promoted_count}</Badge>
            <Badge tone="serenity">졸업 {preview.graduates_count}</Badge>
            <Badge tone="info">전입 {preview.transferred_in_count}</Badge>
            <Badge tone="warning">전출 {preview.transferred_out_count}</Badge>
            <Badge tone="error">유급 {preview.repeaters_count}</Badge>
          </div>
          {unmatchedCount > 0 ? (
            <div
              role="alert"
              className="rounded-md bg-warning-container/80 text-on-warning-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm font-body text-body-sm"
            >
              <Icon name="warning" className="text-[18px] shrink-0 mt-0.5" />
              명단과 기존 학생이 맞지 않는 사람이 {unmatchedCount}명 있습니다. 명단의 이름과 학번을
              확인해 다시 올려 주세요.
            </div>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <label className="inline-flex items-center gap-gutter-sm min-h-10 font-body text-body-md text-on-surface cursor-pointer">
              <input
                type="checkbox"
                checked={onlyNeedsReview}
                onChange={(event) => setOnlyNeedsReview(event.target.checked)}
                className="rounded-xs border-outline-variant text-primary focus:ring-primary"
              />
              검수가 필요한 학생만 보기 ({needsReviewCount}명)
            </label>
            {preview.promotions.length < preview.total_students ? (
              <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                전체 {preview.total_students}명 중 {preview.promotions.length}명만 목록에 나옵니다.
              </span>
            ) : null}
          </div>

          <div className="flex flex-col gap-gutter-sm lg:hidden">
            {visibleStudents.length === 0 ? (
              <EmptyCard>{emptyMessage}</EmptyCard>
            ) : (
              visibleStudents.map((student, idx) => {
                const status = describePromotionStatus(student.status);
                return (
                  <ListCard
                    key={`${student.student_id ?? student.name}-${idx}`}
                    dense
                    title={student.name}
                    caption={`${formatClassLabel(student.current_grade, student.current_class)} → ${formatClassLabel(student.new_grade, student.new_class, student.new_number)}`}
                    trailing={
                      <span className="flex flex-col items-end gap-1 shrink-0">
                        <Badge tone={status.tone} size="sm">
                          {status.label}
                        </Badge>
                        {student.needs_review ? (
                          <Badge tone="warning" size="sm">
                            검수 필요
                          </Badge>
                        ) : null}
                      </span>
                    }
                    onSelect={
                      student.student_id && !isLocked ? () => reviewStudent(student) : undefined
                    }
                  />
                );
              })
            )}
          </div>
          <div className="max-lg:hidden bg-surface-container-lowest rounded-lg overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                <tr>
                  {columns.map((column) => (
                    <th key={column} scope="col" className={headClass}>
                      {column}
                    </th>
                  ))}
                  <th scope="col" className={headClass}>
                    <span className="sr-only">검수</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30 font-body text-body-md text-on-surface-variant tabular-nums">
                {visibleStudents.length === 0 ? (
                  <EmptyRow colSpan={6}>{emptyMessage}</EmptyRow>
                ) : (
                  visibleStudents.map((student, idx) => {
                    const status = describePromotionStatus(student.status);
                    return (
                      <tr key={`${student.student_id ?? student.name}-${idx}`}>
                        <td className={cn(cellClass, "font-title text-title-md text-on-surface")}>
                          {student.name}
                        </td>
                        <td className={cellClass}>
                          {formatClassLabel(student.current_grade, student.current_class)}
                        </td>
                        <td className={cellClass}>
                          {formatClassLabel(
                            student.new_grade,
                            student.new_class,
                            student.new_number,
                          )}
                        </td>
                        <td className={cellClass}>
                          <span className="inline-flex items-center gap-gutter-xs">
                            <Badge tone={status.tone}>{status.label}</Badge>
                            {student.needs_review ? <Badge tone="warning">검수 필요</Badge> : null}
                          </span>
                        </td>
                        <td className={cellClass}>{student.retention_until ?? "—"}</td>
                        <td className={cn(cellClass, "text-right")}>
                          {student.student_id && !isLocked ? (
                            <Button
                              variant="text"
                              size="sm"
                              label="md"
                              aria-label={`검수, ${student.name}`}
                              onClick={() => reviewStudent(student)}
                            >
                              검수
                            </Button>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end">
            <Button disabled={isBusy} onClick={() => setStep(3)}>
              다음: 확정
            </Button>
          </div>
        </section>
      ) : null}

      {currentStep === 3 && roster && preview ? (
        <Card aria-label="진급 확정" className="gap-gutter-md">
          <CardHeader title={`${targetYear}학년도 진급 확정`} />
          {outcome?.state === "done" ? (
            <div
              role="status"
              className="rounded-md bg-success-container/60 text-on-success-container p-gutter-md font-body text-body-md tabular-nums text-pretty"
            >
              {outcome.summary}
            </div>
          ) : outcome?.state === "running" ? (
            <div
              role="status"
              className="rounded-md bg-surface-container-low p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm font-body text-body-md text-on-surface"
            >
              진급을 확정하는 중입니다.
              <Button
                variant="secondary"
                size="compact"
                onClick={() => showProgress(outcome.taskId)}
              >
                진행 상황 보기
              </Button>
            </div>
          ) : (
            <>
              {outcome?.state === "failed" ? (
                <div
                  role="alert"
                  className="rounded-md bg-error-container text-error px-gutter-md py-gutter-sm font-body text-body-sm"
                >
                  진급 확정 작업이 실패했습니다. 학생 학적이 일부 바뀌었는지 확인한 뒤 다시 확정하세요.
                </div>
              ) : null}
              <dl className="grid grid-cols-[auto_1fr] gap-x-gutter-md gap-y-gutter-xs font-body text-body-md tabular-nums">
                <dt className="text-on-surface-variant">명단</dt>
                <dd className="text-on-surface break-all">{roster.fileName}</dd>
                <dt className="text-on-surface-variant">학생</dt>
                <dd className="text-on-surface">
                  전체 {preview.total_students}명 · 정상 진급 {preview.normal_promoted_count}명 · 졸업{" "}
                  {preview.graduates_count}명
                </dd>
                <dt className="text-on-surface-variant">남은 확인</dt>
                <dd
                  className={
                    needsReviewCount + unmatchedCount > 0 ? "text-error" : "text-on-surface"
                  }
                >
                  {needsReviewCount + unmatchedCount > 0
                    ? `검수 필요 ${needsReviewCount}명 · 명단 불일치 ${unmatchedCount}명`
                    : "없음"}
                </dd>
              </dl>
              <label className="flex items-start gap-gutter-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmChecked}
                  disabled={isBusy}
                  onChange={(e) => setConfirmChecked(e.target.checked)}
                  className="mt-1 rounded-xs border-outline-variant text-error focus:ring-error"
                />
                <span className="font-body text-body-md text-on-surface text-pretty">
                  {needsReviewCount + unmatchedCount > 0
                    ? `아직 확인하지 않은 학생이 있음을 알고 있으며, 위 명단으로 ${targetYear}학년도 진급을 확정합니다.`
                    : `위 명단으로 ${targetYear}학년도 진급을 확정합니다.`}
                </span>
              </label>
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <Button disabled={isBusy || !confirmChecked} onClick={() => void handleConfirm()}>
                  {isBusy ? "처리 중..." : "진급 확정"}
                </Button>
                <Button
                  variant="secondary"
                  disabled={isBusy || !confirmChecked}
                  onClick={() => void handleConfirmInBackground()}
                >
                  백그라운드에서 확정
                </Button>
              </div>
              <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                학생이 많아 오래 걸리면 백그라운드에서 확정하세요. 다른 화면으로 옮겨도 계속 진행됩니다.
              </p>
            </>
          )}
          <p className="pt-gutter-sm border-t border-outline-variant/40 font-body text-body-sm text-on-surface-variant text-pretty">
            담임·부담임과 맡은 권한은 화면 위에서 {targetYear}학년도를 고른 뒤 사용자·명단에서 바꿉니다.
          </p>
        </Card>
      ) : null}
    </>
  );
}

"use client";

import { useState } from "react";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageTitle } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FilePicker } from "@/components/ui/file-picker";
import { Card, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { EmptyCard, ListCard } from "@/components/ui/list-card";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { EmptyRow } from "@/components/ui/table-rows";
import {
  adminApi,
  ApiError,
  tasksApi,
  useAcademicYear,
  type DelegatedPermission,
  type TeacherPosition,
} from "@/lib/api";
import type {
  PromotionPreview,
  PromotionPreviewStudent,
} from "@/lib/api/endpoints/admin";
import { cn } from "@/lib/cn";
import { formatClassLabel, promotionStatusLabel, promotionStatusTone } from "./changes";

type MappingRow = {
  id: string;
  teacher_id: string;
  position: TeacherPosition;
  grade: string;
  class_num: string;
  delegated_permissions: DelegatedPermission[];
};

const PERM_OPTIONS: Array<{ code: DelegatedPermission; label: string }> = [
  { code: "EXCEL_UPLOAD", label: "Excel 업로드" },
  { code: "BATCH_CONFIRM", label: "일괄 확정" },
  { code: "COMMITTEE_DELIBERATE", label: "위원회 심의" },
  { code: "DEMERIT_ALERT_RECEIVER", label: "벌점 알림" },
];

const columns = ["학생 ID", "이름", "현재 학적", "신규 반편성", "상태", "보존 만료일"];
const cellClass = "px-gutter-md py-gutter-sm whitespace-nowrap";
const headClass = cn(cellClass, "font-label text-label-md text-on-surface-variant");

export function ChangeList() {
  const { open } = useDialog();
  const { year: activeYear } = useAcademicYear();

  const [step, setStep] = useState(0);
  const [sourceYear, setSourceYear] = useState<number>(activeYear);
  const [targetYear, setTargetYear] = useState<number>(activeYear + 1);

  const [prepareResult, setPrepareResult] = useState<{
    target_year: number;
    status: string;
    copied_items_count: number;
  } | null>(null);

  const [rosterFile, setRosterFile] = useState<File | null>(null);
  const [rosterToken, setRosterToken] = useState<string>("");
  const [parsedCount, setParsedCount] = useState<number | null>(null);
  const [preview, setPreview] = useState<PromotionPreview | null>(null);

  const [mappings, setMappings] = useState<MappingRow[]>([
    {
      id: "row-1",
      teacher_id: "",
      position: "정담임",
      grade: "1",
      class_num: "1",
      delegated_permissions: [],
    },
  ]);
  const [reassignCount, setReassignCount] = useState<number | null>(null);
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [confirmedResult, setConfirmedResult] = useState<{
    target_year: number;
    promoted_count: number;
    graduated_count: number;
    academic_records_created: number;
    executed_at: string;
  } | null>(null);

  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handlePrepare(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isBusy) return;
    setIsBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await adminApi.preparePromotion({
        source_year: sourceYear,
        target_year: targetYear,
      });
      setPrepareResult(res);
      setNotice(
        `${res.target_year}학년도(${res.status}) 준비 완료 · 기준 항목 ${res.copied_items_count}건 복제됨`,
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "진급 준비에 실패했습니다.");
    } finally {
      setIsBusy(false);
    }
  }

  async function handleDownloadRosterTemplate() {
    setError(null);
    try {
      const blob = await adminApi.downloadPromotionRosterTemplate();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "promotion_roster_template.xlsx";
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "반편성 양식 다운로드에 실패했습니다.");
    }
  }

  async function handleUploadRoster(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!rosterFile || isBusy) return;
    setIsBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await adminApi.uploadPromotionAssignments(rosterFile, targetYear);
      setRosterToken(res.roster_token);
      setParsedCount(res.parsed_students_count);
      const pv = await adminApi.previewPromotion({
        target_year: targetYear,
        roster_token: res.roster_token,
      });
      setPreview(pv);
      setNotice(`반편성 명단 ${res.parsed_students_count}명 파싱 및 미리보기 완료`);
      setStep(2);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "반편성 명단 업로드에 실패했습니다.");
    } finally {
      setIsBusy(false);
    }
  }

  async function loadPreview(token = rosterToken) {
    if (!token.trim()) {
      setError("반편성 토큰(roster_token)이 필요합니다.");
      return;
    }
    setIsBusy(true);
    setError(null);
    try {
      const pv = await adminApi.previewPromotion({
        target_year: targetYear,
        roster_token: token.trim(),
      });
      setPreview(pv);
      setStep(2);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "진급 미리보기를 불러오지 못했습니다.");
    } finally {
      setIsBusy(false);
    }
  }

  function reviewStudent(student: PromotionPreviewStudent) {
    if (!student.student_id) return;
    open("promotion-detail", {
      data: {
        studentId: student.student_id,
        rosterToken,
        name: student.name,
        code: `#${student.student_id}`,
        previousClass: formatClassLabel(student.current_grade, student.current_class),
        nextClass: formatClassLabel(student.new_grade, student.new_class, student.new_number),
        verdict: student.status,
        onSaved: () => void loadPreview(rosterToken),
      },
    });
  }

  function updateMapping(id: string, patch: Partial<MappingRow>) {
    setMappings((prev) => prev.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  }

  function toggleMappingPerm(id: string, code: DelegatedPermission) {
    setMappings((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const exists = row.delegated_permissions.includes(code);
        return {
          ...row,
          delegated_permissions: exists
            ? row.delegated_permissions.filter((p) => p !== code)
            : [...row.delegated_permissions, code],
        };
      }),
    );
  }

  async function handleReassignTeachers() {
    setError(null);
    setNotice(null);
    const validMappings = mappings
      .filter((row) => row.teacher_id.trim())
      .map((row) => ({
        teacher_id: Number(row.teacher_id),
        position: row.position,
        grade: row.position === "일반교사" ? null : Number(row.grade) || null,
        class_num: row.position === "일반교사" ? null : Number(row.class_num) || null,
        delegated_permissions: row.delegated_permissions,
      }));
    if (validMappings.length === 0) {
      setError("최소 1명 이상의 교사 ID를 입력해 주세요.");
      return;
    }
    setIsBusy(true);
    try {
      const res = await adminApi.reassignPromotionTeachers({
        target_year: targetYear,
        mappings: validMappings,
      });
      setReassignCount(res.reassigned_count);
      setNotice(`교사 ${res.reassigned_count}명 배정 예약이 저장되었습니다.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "교사 재배정 저장에 실패했습니다.");
    } finally {
      setIsBusy(false);
    }
  }

  async function handleConfirmPromotion() {
    if (!rosterToken.trim() || !confirmChecked || isBusy) return;
    setIsBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await adminApi.confirmPromotion({
        target_year: targetYear,
        roster_token: rosterToken.trim(),
      });
      setConfirmedResult(res);
      setNotice(`${res.target_year}학년도 진급이 확정되었습니다.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "진급 확정에 실패했습니다.");
    } finally {
      setIsBusy(false);
    }
  }

  async function handleConfirmAsBatch() {
    if (!rosterToken.trim() || !confirmChecked || isBusy) return;
    setIsBusy(true);
    setError(null);
    try {
      const task = await tasksApi.create({
        task_type: "ANNUAL_PROMOTION",
        payload: {
          target_year: targetYear,
          roster_token: rosterToken.trim(),
        },
      });
      open("batch-progress", {
        data: {
          taskId: task.task_id,
          title: `${targetYear}학년도 진급 일괄 확정`,
          unit: "명",
        },
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "배치 작업 등록에 실패했습니다.");
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <>
      <div className="flex flex-col gap-gutter-sm">
        <Breadcrumb items={["관리자", "진급·졸업"]} />
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm lg:gap-gutter-md">
          <div className="contents lg:flex lg:flex-wrap lg:items-center lg:gap-gutter-md">
            <PageTitle>진급·졸업</PageTitle>
            <div className="max-lg:order-last max-lg:w-full">
              <SegmentedTabs
                label="진급·졸업 단계"
                size="sm"
                mobile="chips-primary"
                defaultIndex={step}
                items={[
                  { label: "1. 진급 준비" },
                  { label: "2. 반편성 매칭" },
                  { label: "3. 변동자 검수" },
                  { label: "4. 권한 재배정 · 확정" },
                ]}
                onChange={setStep}
              />
            </div>
          </div>
          <Button variant="secondary" size="compact" dialog="graduate-cleanup" smallOnMobile>
            <Icon name="inventory_2" className="text-[16px] lg:text-[18px] text-primary" />
            졸업생 보관·정리
          </Button>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-md bg-error-container px-gutter-md py-gutter-sm text-error font-body text-body-sm"
        >
          {error}
        </div>
      ) : null}
      {notice ? (
        <div
          role="status"
          className="rounded-md bg-success-container/60 px-gutter-md py-gutter-sm text-on-success-container font-body text-body-sm"
        >
          {notice}
        </div>
      ) : null}

      {step === 0 ? (
        <Card aria-label="1단계 진급 준비" className="gap-gutter-md">
          <CardHeader title="1. 다음 학년도 준비 및 기준 복제" />
          <form onSubmit={(e) => void handlePrepare(e)} className="flex flex-wrap items-end gap-gutter-md">
            <div className="flex flex-col gap-gutter-sm">
              <label htmlFor="promo-src-year" className="font-label text-label-md">
                원본 학년도
              </label>
              <input
                id="promo-src-year"
                type="number"
                min={2000}
                max={2099}
                value={sourceYear}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setSourceYear(next);
                  setTargetYear(next + 1);
                }}
                className="w-32 min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest tabular-nums"
              />
            </div>
            <div className="flex flex-col gap-gutter-sm">
              <label htmlFor="promo-tgt-year" className="font-label text-label-md">
                대상 학년도 (원본 + 1)
              </label>
              <input
                id="promo-tgt-year"
                type="number"
                min={2001}
                max={2100}
                value={targetYear}
                onChange={(e) => setTargetYear(Number(e.target.value))}
                className="w-32 min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest tabular-nums"
              />
            </div>
            <Button type="submit" disabled={isBusy}>
              {isBusy ? "준비 중..." : "학년도 준비 및 기준 복제"}
            </Button>
          </form>
          {prepareResult ? (
            <div className="rounded-md bg-surface-container-low p-gutter-md font-body text-body-sm tabular-nums">
              대상 학년도: {prepareResult.target_year} ({prepareResult.status}) · 복제 항목:{" "}
              {prepareResult.copied_items_count}건
            </div>
          ) : null}
        </Card>
      ) : null}

      {step === 1 ? (
        <Card aria-label="2단계 반편성 매칭" className="gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <CardHeader title="2. 반편성 명단 XLSX 업로드 및 매칭" />
            <Button
              type="button"
              variant="secondary"
              size="compact"
              onClick={() => void handleDownloadRosterTemplate()}
              className="gap-gutter-xs"
            >
              <Icon name="download" className="text-[18px]" />
              양식 받기 (.xlsx)
            </Button>
          </div>
          <p className="font-body text-body-sm text-on-surface-variant">
            필수 열: <code>학생고유번호</code>, <code>학년</code>, <code>반</code>,{" "}
            <code>번호</code> (선택: <code>학과</code> · 포트폴리오 명렬표 업로드 시 민감 정보 열은
            자동 무시)
          </p>
          <form onSubmit={(e) => void handleUploadRoster(e)} className="flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-end gap-gutter-md">
              <div className="flex flex-col gap-gutter-sm">
                <label htmlFor="roster-year" className="font-label text-label-md">
                  대상 학년도
                </label>
                <input
                  id="roster-year"
                  type="number"
                  value={targetYear}
                  onChange={(e) => setTargetYear(Number(e.target.value))}
                  className="w-32 min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest tabular-nums"
                />
              </div>
              <div className="flex-1 min-w-[240px] flex flex-col gap-gutter-sm">
                <label htmlFor="roster-file" className="font-label text-label-md">
                  반편성 XLSX 파일 (최대 50MB)
                </label>
                <FilePicker
                  id="roster-file"
                  accept=".xlsx"
                  file={rosterFile}
                  onChange={setRosterFile}
                  placeholder="반편성 또는 포트폴리오 명렬(.xlsx)을 선택하세요"
                />
              </div>
              <Button type="submit" disabled={isBusy || !rosterFile}>
                {isBusy ? "업로드 중..." : "업로드 및 미리보기"}
              </Button>
            </div>
            <div className="pt-gutter-sm border-t border-outline-variant/40 flex flex-wrap items-end gap-gutter-sm">
              <div className="flex-1 min-w-[220px] flex flex-col gap-gutter-sm">
                <label htmlFor="roster-token" className="font-label text-label-md">
                  기존 반편성 토큰 (roster_token) 불러오기
                </label>
                <input
                  id="roster-token"
                  type="text"
                  value={rosterToken}
                  onChange={(e) => setRosterToken(e.target.value)}
                  placeholder="업로드 후 발급된 토큰"
                  className="min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-mono text-mono-sm"
                />
              </div>
              <Button
                variant="secondary"
                disabled={isBusy || !rosterToken.trim()}
                onClick={() => void loadPreview(rosterToken)}
              >
                미리보기 조회
              </Button>
            </div>
            {parsedCount !== null ? (
              <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
                파싱된 학생 수: {parsedCount}명 · 토큰: <code>{rosterToken}</code>
              </p>
            ) : null}
          </form>
        </Card>
      ) : null}

      {step === 2 ? (
        <section aria-label="학적 변동자 검수 목록" className="flex flex-col gap-gutter-md">
          {preview ? (
            <div className="flex flex-wrap items-center gap-gutter-xs lg:gap-gutter-sm tabular-nums">
              <Badge tone="pending">전체 {preview.total_students}</Badge>
              <Badge tone="success">정상 진급 {preview.normal_promoted_count}</Badge>
              <Badge tone="serenity">졸업 {preview.graduates_count}</Badge>
              <Badge tone="info">전입 {preview.transferred_in_count}</Badge>
              <Badge tone="warning">전출 {preview.transferred_out_count}</Badge>
              <Badge tone="error">유급 {preview.repeaters_count}</Badge>
              <Badge tone="error">매칭 누락 {preview.unmatched_count}</Badge>
            </div>
          ) : (
            <Card>
              <p className="font-body text-body-sm text-on-surface-variant">
                2단계에서 반편성 명단을 업로드하거나 토큰으로 미리보기를 불러오면 검수 대상 학생이
                표시됩니다.
              </p>
            </Card>
          )}

          {preview ? (
            <>
              <div className="flex flex-col gap-gutter-sm lg:hidden">
                {preview.promotions.length === 0 ? (
                  <EmptyCard>표시할 대상 학생이 없습니다.</EmptyCard>
                ) : (
                  preview.promotions.map((student, idx) => (
                    <ListCard
                      key={`${student.student_id ?? student.name}-${idx}`}
                      dense
                      title={`${student.name}${student.student_id ? ` · #${student.student_id}` : ""}`}
                      caption={`${formatClassLabel(student.current_grade, student.current_class)} → ${formatClassLabel(student.new_grade, student.new_class, student.new_number)}`}
                      trailing={
                        <Badge tone={promotionStatusTone(student.status)} size="sm">
                          {promotionStatusLabel(student.status)}
                        </Badge>
                      }
                      onSelect={student.student_id ? () => reviewStudent(student) : undefined}
                    />
                  ))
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
                      <th scope="col" className={cn(headClass, "text-right")}>
                        상세 검수
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/30 font-body text-body-md text-on-surface-variant tabular-nums">
                    {preview.promotions.length === 0 ? (
                      <EmptyRow colSpan={7}>표시할 대상 학생이 없습니다.</EmptyRow>
                    ) : (
                      preview.promotions.map((student, idx) => (
                        <tr
                          key={`${student.student_id ?? student.name}-${idx}`}
                          className="hover:bg-surface-container-low/40 transition-colors"
                        >
                          <td className={cn(cellClass, "font-mono text-label-md")}>
                            {student.student_id ?? "—"}
                          </td>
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
                            <Badge tone={promotionStatusTone(student.status)}>
                              {promotionStatusLabel(student.status)}
                            </Badge>
                          </td>
                          <td className={cellClass}>{student.retention_until ?? "—"}</td>
                          <td className={cn(cellClass, "text-right")}>
                            {student.student_id ? (
                              <button
                                type="button"
                                onClick={() => reviewStudent(student)}
                                className="px-gutter-sm py-1 rounded-md text-primary hover:bg-primary-soft font-label text-label-md"
                              >
                                상세 검수
                              </button>
                            ) : (
                              <span className="text-on-surface-variant">—</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}
        </section>
      ) : null}

      {step === 3 ? (
        <div className="flex flex-col gap-gutter-md">
          <Card aria-label="교사 재배정" className="gap-gutter-md">
            <CardHeader title="교사 담임 · 위임 권한 재배정 (선택)">
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  setMappings((prev) => [
                    ...prev,
                    {
                      id: `row-${Date.now()}`,
                      teacher_id: "",
                      position: "일반교사",
                      grade: "",
                      class_num: "",
                      delegated_permissions: [],
                    },
                  ])
                }
              >
                행 추가
              </Button>
            </CardHeader>
            <p className="font-body text-body-sm text-on-surface-variant">
              대상 학년도({targetYear}) 진급 확정 시 함께 반영할 교사 번호와 직책을 입력하세요.
            </p>
            <div className="flex flex-col gap-gutter-sm">
              {mappings.map((row) => (
                <div
                  key={row.id}
                  className="rounded-md bg-surface-container-low p-gutter-sm flex flex-wrap items-center gap-gutter-sm"
                >
                  <input
                    type="number"
                    min={1}
                    placeholder="teacher_id"
                    value={row.teacher_id}
                    onChange={(e) => updateMapping(row.id, { teacher_id: e.target.value })}
                    className="w-28 min-h-9 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest tabular-nums"
                  />
                  <select
                    value={row.position}
                    onChange={(e) => {
                      const pos = e.target.value as TeacherPosition;
                      updateMapping(row.id, {
                        position: pos,
                        grade: pos === "일반교사" ? "" : row.grade || "1",
                        class_num: pos === "일반교사" ? "" : row.class_num || "1",
                      });
                    }}
                    className="min-h-9 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest"
                  >
                    <option value="정담임">정담임</option>
                    <option value="부담임">부담임</option>
                    <option value="일반교사">일반교사</option>
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={3}
                    placeholder="학년"
                    disabled={row.position === "일반교사"}
                    value={row.grade}
                    onChange={(e) => updateMapping(row.id, { grade: e.target.value })}
                    className="w-20 min-h-9 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest disabled:bg-surface-container"
                  />
                  <input
                    type="number"
                    min={1}
                    max={127}
                    placeholder="반"
                    disabled={row.position === "일반교사"}
                    value={row.class_num}
                    onChange={(e) => updateMapping(row.id, { class_num: e.target.value })}
                    className="w-20 min-h-9 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest disabled:bg-surface-container"
                  />
                  <div className="flex flex-wrap gap-gutter-xs">
                    {PERM_OPTIONS.map((perm) => (
                      <label
                        key={perm.code}
                        className="inline-flex items-center gap-1 font-label text-label-sm cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={row.delegated_permissions.includes(perm.code)}
                          onChange={() => toggleMappingPerm(row.id, perm.code)}
                        />
                        {perm.label}
                      </label>
                    ))}
                  </div>
                  {mappings.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => setMappings((prev) => prev.filter((item) => item.id !== row.id))}
                      className="ml-auto font-label text-label-sm text-error hover:underline"
                    >
                      삭제
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-sm text-on-surface-variant">
                {reassignCount !== null ? `최근 저장됨: ${reassignCount}명` : ""}
              </span>
              <Button variant="secondary" disabled={isBusy} onClick={() => void handleReassignTeachers()}>
                교사 배정 예약 저장
              </Button>
            </div>
          </Card>

          <Card aria-label="최종 진급 확정" className="gap-gutter-md">
            <CardHeader title={`${targetYear}학년도 진급 최종 확정`} />
            <label className="flex items-center gap-gutter-sm cursor-pointer">
              <input
                type="checkbox"
                checked={confirmChecked}
                onChange={(e) => setConfirmChecked(e.target.checked)}
                className="rounded border-outline-variant text-error focus:ring-error"
              />
              <span className="font-body text-body-md text-on-surface">
                변동자 검수와 교사 재배정을 확인했으며 진급 확정을 진행합니다.
              </span>
            </label>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <Button
                variant="primary"
                disabled={isBusy || !confirmChecked || !rosterToken.trim()}
                onClick={() => void handleConfirmPromotion()}
              >
                {isBusy ? "확정 중..." : "진급 즉시 확정"}
              </Button>
              <Button
                variant="secondary"
                disabled={isBusy || !confirmChecked || !rosterToken.trim()}
                onClick={() => void handleConfirmAsBatch()}
              >
                배치 작업으로 확정
              </Button>
            </div>
            {confirmedResult ? (
              <div className="rounded-md bg-success-container/50 p-gutter-md font-body text-body-sm tabular-nums">
                진급 {confirmedResult.promoted_count}명 · 졸업 {confirmedResult.graduated_count}명 ·
                학적 레코드 생성 {confirmedResult.academic_records_created}건 · 실행 시각{" "}
                {confirmedResult.executed_at}
              </div>
            ) : null}
          </Card>
        </div>
      ) : null}
    </>
  );
}

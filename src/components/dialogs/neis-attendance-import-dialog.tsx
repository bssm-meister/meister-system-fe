"use client";

import { useState } from "react";
import {
  checkXlsxFile,
  ImportErrorTable,
  ImportItemSelect,
  useImportItems,
  YearMismatchCheck,
  type ImportItem,
} from "@/components/dialogs/import-parts";
import { ErrorNotice } from "@/components/ui/error-notice";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FilePicker } from "@/components/ui/file-picker";
import { Icon } from "@/components/ui/icon";
import { ApiError, neisExcelApi, useAcademicYear, volunteerApi } from "@/lib/api";
import type { AttendanceConfirmResult, AttendancePreview } from "@/lib/api/endpoints/neis-excel";
import { attendancePolicyFor, attendanceScore } from "@/lib/api/endpoints/volunteer";
import { cn } from "@/lib/cn";
import { notifyDataChanged } from "@/lib/data-events";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";

type NeisAttendanceImportDialogProps = {
  onClose: () => void;
  /** 출결 기록을 저장한 뒤 부른다 */
  onImported: () => void;
};

const headClass =
  "px-gutter-sm py-gutter-xs font-label text-label-md text-on-surface-variant whitespace-nowrap";
const cellClass = "px-gutter-sm py-gutter-sm font-body text-body-sm whitespace-nowrap";

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** 빈칸이나 음수는 null. 빈칸을 0점으로 읽지 않는다. */
function parseScore(raw: string): number | null {
  const value = Number(raw);
  return raw.trim() === "" || !Number.isFinite(value) || value < 0 ? null : value;
}

function ScoreField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1 font-label text-label-md text-on-surface">
      {label}
      <input
        type="number"
        min={0}
        step="0.01"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest tabular-nums"
      />
    </label>
  );
}

/** 나이스 출결상황 파일을 읽어 출결 기록을 저장하고, 원하면 평가 항목 하나의 점수로도 반영한다. */
export default function NeisAttendanceImportDialog({
  onClose,
  onImported,
}: NeisAttendanceImportDialogProps) {
  const { year } = useAcademicYear();

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<AttendancePreview | null>(null);
  const [result, setResult] = useState<AttendanceConfirmResult | null>(null);
  const [isMismatchConfirmed, setIsMismatchConfirmed] = useState(false);

  const itemSource = useImportItems(year, preview?.grade ?? null);
  const [givesScore, setGivesScore] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ImportItem | null>(null);
  const [perfectInput, setPerfectInput] = useState("10");
  const [absenceInput, setAbsenceInput] = useState("1");
  const [lateInput, setLateInput] = useState("0.2");

  const fileYear = preview?.year ?? year;
  const criteria = useKeyedLoad(`attendance-policy:${fileYear}`, () =>
    volunteerApi.getCriteria({ year: fileYear }),
  );
  const admissionYear = preview ? preview.year - preview.grade + 1 : null;
  /** 저장하면 자동으로 적용되는 배점. 기준을 불러오지 못했으면 점수를 짐작하지 않는다. */
  const autoPolicy =
    criteria.data && admissionYear !== null
      ? attendancePolicyFor(criteria.data, admissionYear)
      : null;

  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const perfectScore = parseScore(perfectInput);
  const absencePenalty = parseScore(absenceInput);
  const latePenalty = parseScore(lateInput);
  const hasScoreRule =
    selectedItem !== null &&
    perfectScore !== null &&
    absencePenalty !== null &&
    latePenalty !== null;
  const hasAttendanceItem = itemSource.items.some((item) => item.label.includes("출결"));
  const hasYearMismatch = preview !== null && preview.year !== year;

  function handleFileSelect(selected: File | null) {
    const problem = selected ? checkXlsxFile(selected) : null;
    setError(problem);
    setFile(problem ? null : selected);
  }

  async function handlePreview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || isBusy) return;
    setIsBusy(true);
    setError(null);
    try {
      setPreview(await neisExcelApi.previewAttendance(file, year));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "출결 파일을 읽지 못했습니다.");
    } finally {
      setIsBusy(false);
    }
  }

  async function handleConfirm() {
    if (!preview || isBusy || (givesScore && !hasScoreRule)) return;
    setError(null);
    setIsBusy(true);
    try {
      const res = await neisExcelApi.confirmAttendance({
        preview_token: preview.preview_token,
        score_mode: givesScore ? "PERFECT_OR_DEDUCT" : "NONE",
        item_id: givesScore ? Number(selectedItem?.id) : null,
        perfect_score: givesScore ? perfectScore : null,
        unexcused_absence_penalty: givesScore ? (absencePenalty ?? 0) : 0,
        unexcused_late_penalty: givesScore ? (latePenalty ?? 0) : 0,
      });
      setResult(res);
      onImported();
      if (res.granted_count > 0 || res.saved_count > 0) notifyDataChanged("submissions");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "출결 기록을 저장하지 못했습니다.");
    } finally {
      setIsBusy(false);
    }
  }

  function resetAll() {
    setPreview(null);
    setResult(null);
    setFile(null);
    setSelectedItem(null);
    setIsMismatchConfirmed(false);
    setError(null);
  }

  // 결과 화면은 틀을 새로 만든다. 앞에서 입력한 내용 때문에 닫을 때 "저장하지 않고"를 묻지 않게 한다.
  if (result) {
    const students = new Map(preview?.items.map((item) => [item.student_id, item]));
    const hasFailure = result.grant_failed_count > 0;
    return (
      <DialogFrame
        key="result"
        labelledBy="neis-att-result-title"
        onClose={onClose}
        className="max-w-[820px]"
      >
        <DialogHeader
          titleId="neis-att-result-title"
          title={
            hasFailure
              ? "출결은 저장했지만 점수를 일부 넣지 못했습니다"
              : "출결 기록을 저장했습니다"
          }
          icon={hasFailure ? "warning" : "check_circle"}
          tone={hasFailure ? "warning" : "success"}
        />
        <div role="status" className="flex flex-wrap items-center gap-gutter-xs tabular-nums">
          <Badge tone="serenity">{result.year}학년도</Badge>
          <Badge tone="success">출결 저장 {result.saved_count}명</Badge>
          {givesScore ? (
            <>
              <Badge tone="info">점수 반영 {result.granted_count}명</Badge>
              <Badge tone={hasFailure ? "error" : "pending"}>
                점수 실패 {result.grant_failed_count}명
              </Badge>
            </>
          ) : null}
        </div>
        {result.grant_errors.length > 0 ? (
          <ImportErrorTable
            subject="학생"
            rows={result.grant_errors.map((item) => {
              const student = students.get(item.student_id);
              return {
                name: student ? `${student.number}번 ${student.name}` : "이름을 알 수 없는 학생",
                reason: item.reason,
              };
            })}
          />
        ) : null}
        <DialogFooter>
          <Button variant="secondary" size="compact" pill onClick={resetAll}>
            다른 파일 올리기
          </Button>
          <Button variant="primary" size="md" pill closesDialog>
            확인
          </Button>
        </DialogFooter>
      </DialogFrame>
    );
  }

  return (
    <DialogFrame
      key="form"
      labelledBy="neis-att-title"
      describedBy="neis-att-desc"
      busy={isBusy}
      onClose={onClose}
      className="max-w-[820px]"
    >
      <DialogHeader
        titleId="neis-att-title"
        title="출결상황 올리기"
        descriptionId="neis-att-desc"
        description={`${year}학년도 출결 기록을 저장하면 인성/직업의식 영역에 입학년도별 출결 배점으로 자동 반영됩니다.`}
      />

      {!preview ? (
        <form
          aria-busy={isBusy}
          onSubmit={(e) => void handlePreview(e)}
          className="flex flex-col gap-gutter-md"
        >
          {error ? <ErrorNotice>{error}</ErrorNotice> : null}
          <div className="flex flex-col gap-gutter-xs min-w-0">
            <label htmlFor="neis-att-file" className="font-label text-label-md text-on-surface">
              나이스 학교생활기록부 출결상황
            </label>
            <FilePicker
              id="neis-att-file"
              accept=".xlsx"
              file={file}
              onChange={handleFileSelect}
              disabled={isBusy}
              placeholder="출결상황 파일 선택"
              hint=".xlsx · 최대 2MB"
            />
          </div>
          <p className="font-body text-body-sm text-on-surface-variant">
            나이스에서 받은 파일을 고치지 않고 그대로 올리세요. 1·2학기 구분 없이 새로 올린
            파일 기준으로 해당 학년도·학생의 출결 기록이 덮어쓰기됩니다.
          </p>
          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button
              variant="primary"
              size="md"
              pill
              type="submit"
              disabled={isBusy || !file}
              className="gap-gutter-sm"
            >
              <Icon name="preview" className="text-[18px]" />
              {isBusy ? "파일을 읽는 중..." : "내용 확인"}
            </Button>
          </DialogFooter>
        </form>
      ) : (
        <div aria-busy={isBusy} className="flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-xs rounded-md bg-surface-container-low px-gutter-md py-gutter-sm tabular-nums">
            <Badge tone="serenity">
              {preview.year}학년도 · {preview.grade}학년 {preview.class_no}반
            </Badge>
            <Badge tone="success">확인된 학생 {preview.matched_count}명</Badge>
            <Badge tone={preview.unmatched_count > 0 ? "warning" : "pending"}>
              명단에 없음 {preview.unmatched_count}명
            </Badge>
            <Button
              variant="text"
              size="sm"
              disabled={isBusy}
              onClick={resetAll}
              className="ml-auto"
            >
              파일 변경
            </Button>
          </div>

          {hasYearMismatch ? (
            <YearMismatchCheck checked={isMismatchConfirmed} onChange={setIsMismatchConfirmed}>
              지금 보고 있는 학년도는 <strong>{year}학년도</strong>인데, 이 파일은{" "}
              <strong>{preview.year}학년도</strong> 출결로 저장됩니다.
            </YearMismatchCheck>
          ) : null}

          <div className="shrink-0 rounded-md bg-surface-container-lowest border border-outline-variant/40 max-h-60 overflow-auto">
            <table className="w-full border-collapse text-left">
              <thead className="sticky top-0 bg-surface-container-low border-b border-outline-variant/40">
                <tr>
                  <th scope="col" className={headClass}>
                    번호
                  </th>
                  <th scope="col" className={headClass}>
                    이름
                  </th>
                  <th scope="col" className={cn(headClass, "text-right")}>
                    수업일수
                  </th>
                  <th scope="col" className={cn(headClass, "text-right")}>
                    미인정 결석
                  </th>
                  <th scope="col" className={cn(headClass, "text-right")}>
                    미인정 지각·조퇴·결과
                  </th>
                  <th scope="col" className={cn(headClass, "text-right")}>
                    질병·기타
                  </th>
                  <th scope="col" className={cn(headClass, "text-right")}>
                    {givesScore ? "예상 점수" : "자동 반영 점수"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30 tabular-nums">
                {preview.items.map((item) => {
                  const unexcusedLate =
                    item.tardy_unexcused + item.early_leave_unexcused + item.result_unexcused;
                  const excused =
                    item.absence_illness +
                    item.absence_other +
                    item.tardy_illness +
                    item.tardy_other +
                    item.early_leave_illness +
                    item.early_leave_other +
                    item.result_illness +
                    item.result_other;
                  return (
                    <tr key={item.student_id}>
                      <td className={cellClass}>{item.number}</td>
                      <td className={cn(cellClass, "text-on-surface")}>{item.name}</td>
                      <td className={cn(cellClass, "text-right")}>{item.school_days}일</td>
                      <td className={cn(cellClass, "text-right")}>{item.absence_unexcused}회</td>
                      <td className={cn(cellClass, "text-right")}>{unexcusedLate}회</td>
                      <td className={cn(cellClass, "text-right text-on-surface-variant")}>
                        {excused}회
                      </td>
                      <td className={cn(cellClass, "text-right text-primary")}>
                        {!givesScore
                          ? autoPolicy
                            ? `${attendanceScore(autoPolicy, item.absence_unexcused, unexcusedLate)}점`
                            : "—"
                          : hasScoreRule
                            ? `${round2(
                                Math.min(
                                  Math.max(
                                    perfectScore -
                                      item.absence_unexcused * absencePenalty -
                                      unexcusedLate * latePenalty,
                                    0,
                                  ),
                                  selectedItem.maxScore ?? perfectScore,
                                ),
                              )}점`
                            : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {preview.unmatched.length > 0 ? (
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">
                명단에서 찾지 못해 저장하지 않는 학생
              </span>
              <ImportErrorTable
                subject="학생"
                rows={preview.unmatched.map((u) => ({
                  name: `${u.grade}-${u.class_no} ${u.number}번 ${u.name}`,
                  reason: u.reason,
                }))}
              />
            </div>
          ) : null}

          <fieldset className="rounded-md bg-surface-container-low p-gutter-md flex flex-col gap-gutter-sm min-w-0">
            <legend className="sr-only">저장 방법</legend>
            <div className="flex flex-wrap gap-x-gutter-md">
              {[
                { value: false, label: "출결 기록 저장 (인성/직업의식 자동 반영)" },
                { value: true, label: "별도 출결 평가 항목에도 점수 반영" },
              ].map((option) => (
                <label
                  key={option.label}
                  className="inline-flex items-center gap-gutter-xs min-h-10 font-body text-body-md text-on-surface cursor-pointer"
                >
                  <input
                    type="radio"
                    name="att-score-mode"
                    checked={givesScore === option.value}
                    onChange={() => setGivesScore(option.value)}
                    className="accent-primary"
                  />
                  {option.label}
                </label>
              ))}
            </div>

            {!givesScore ? (
              <>
                {criteria.error ? (
                  <ErrorNotice onRetry={criteria.reload}>
                    출결 배점을 불러오지 못해 예상 점수를 보여 드리지 못합니다. 출결 기록은
                    저장할 수 있습니다.
                  </ErrorNotice>
                ) : null}
                <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                  별도 출결 평가 항목을 고르지 않아도 출결 기록을 저장하면{" "}
                  <strong className="font-title text-on-surface">인성/직업의식</strong> 영역의 출결
                  점수에 자동 반영됩니다.
                  {autoPolicy
                    ? ` ${admissionYear}년 입학생 배점은 기본 ${autoPolicy.attendance_base_score}점이고, 1회마다 미인정 결석은 ${autoPolicy.attendance_absence_penalty}점, 미인정 지각·조퇴·결과는 ${autoPolicy.attendance_minor_penalty}점을 뺍니다.`
                    : null}{" "}
                  기존 기록이 있으면 새 파일 기준으로 덮어씁니다.
                </p>
              </>
            ) : (
              <>
                {itemSource.status === "ready" && !hasAttendanceItem ? (
                  <p className="rounded-md bg-surface-container-lowest border border-outline-variant/40 px-gutter-sm py-gutter-xs font-body text-body-sm text-on-surface-variant">
                    별도 출결 평가 항목이 등록되어 있지 않다면 위의{" "}
                    <strong className="font-title text-on-surface">
                      출결 기록 저장 (인성/직업의식 자동 반영)
                    </strong>
                    을 선택해 주세요. 항목이 없어도 입학년도별 출결 배점이
                    자동 적용됩니다.
                  </p>
                ) : null}
                <ImportItemSelect
                  id="neis-att-item"
                  source={itemSource}
                  value={selectedItem?.id ?? ""}
                  onChange={(item) => {
                    setSelectedItem(item);
                    if (item?.maxScore) setPerfectInput(String(item.maxScore));
                  }}
                />
                <div className="grid sm:grid-cols-3 gap-gutter-sm items-end">
                  <ScoreField
                    label="미인정이 없을 때 점수"
                    value={perfectInput}
                    onChange={setPerfectInput}
                  />
                  <ScoreField
                    label="미인정 결석 1회 감점"
                    value={absenceInput}
                    onChange={setAbsenceInput}
                  />
                  <ScoreField
                    label="미인정 지각·조퇴·결과 1회 감점"
                    value={lateInput}
                    onChange={setLateInput}
                  />
                </div>
                {!hasScoreRule ? (
                  <p className="font-body text-body-sm text-on-surface-variant">
                    별도 항목과 점수, 감점을 모두 입력하면 학생별 예상 점수가 위 표에 나타납니다.
                    감점이 없으면 0을 입력하세요.
                  </p>
                ) : null}
              </>
            )}
          </fieldset>

          {error ? <ErrorNotice>{error}</ErrorNotice> : null}

          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button
              variant="primary"
              size="md"
              pill
              disabled={
                isBusy ||
                preview.matched_count === 0 ||
                (givesScore && !hasScoreRule) ||
                (hasYearMismatch && !isMismatchConfirmed)
              }
              onClick={() => void handleConfirm()}
              className="gap-gutter-sm"
            >
              <Icon name="save" className="text-[18px]" />
              {isBusy
                ? "저장하는 중..."
                : givesScore
                  ? "출결 저장 및 점수 반영"
                  : "출결 기록 저장"}
            </Button>
          </DialogFooter>
        </div>
      )}
    </DialogFrame>
  );
}

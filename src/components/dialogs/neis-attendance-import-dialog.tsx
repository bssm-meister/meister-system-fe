"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FilePicker } from "@/components/ui/file-picker";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";
import { ApiError, criteriaApi, neisExcelApi, useAcademicYear } from "@/lib/api";
import type {
  AttendanceConfirmResult,
  AttendancePreview,
  AttendanceScoreMode,
} from "@/lib/api/endpoints/neis-excel";

type FlatItem = {
  item_id: number;
  label: string;
  max_score: number;
};

export type NeisAttendanceImportDialogProps = {
  onClose?: () => void;
  onImported?: (result: AttendanceConfirmResult) => void;
};

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * NEIS 학교생활기록부 출결상황 2단계 일괄 등록 다이얼로그.
 * - registry.ts 등록 모드 및 인라인 controlled 모드(onClose 전달)를 모두 지원한다.
 */
export default function NeisAttendanceImportDialog({
  onClose,
  onImported,
}: NeisAttendanceImportDialogProps = {}) {
  const dialog = useDialog();
  const { year } = useAcademicYear();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [semester, setSemester] = useState<1 | 2>(1);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<AttendancePreview | null>(null);
  const [result, setResult] = useState<AttendanceConfirmResult | null>(null);

  const [items, setItems] = useState<FlatItem[]>([]);
  const [isLoadingItems, setIsLoadingItems] = useState(false);
  const [scoreMode, setScoreMode] = useState<AttendanceScoreMode>("NONE");
  const [selectedItemId, setSelectedItemId] = useState<string>("");
  const [perfectScore, setPerfectScore] = useState<string>("100");
  const [absencePenalty, setAbsencePenalty] = useState<string>("10");
  const [latePenalty, setLatePenalty] = useState<string>("3");

  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClose = onClose ?? dialog.close;

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (!el.open) el.showModal();
    return () => {
      if (el.open) el.close();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      setIsLoadingItems(true);
      void (async () => {
        try {
          const tree = await criteriaApi.getTree({ year });
          const rawAreas: Array<Record<string, unknown>> = Array.isArray(tree)
            ? (tree as Array<Record<string, unknown>>)
            : Array.isArray(tree?.areas)
              ? (tree.areas as Array<Record<string, unknown>>)
              : [];
          const flat: FlatItem[] = [];
          for (const area of rawAreas) {
            const areaLabel = String(area.area_name ?? area.name ?? "영역");
            const areaItems = Array.isArray(area.items)
              ? (area.items as Array<Record<string, unknown>>)
              : [];
            for (const item of areaItems) {
              const id = Number(item.item_id);
              if (!Number.isFinite(id) || id <= 0) continue;
              const maxScore = Number(item.max_score ?? 100);
              const itemName = String(item.name ?? `항목 #${id}`);
              flat.push({
                item_id: id,
                label: `[${areaLabel}] ${itemName} (만점 ${maxScore})`,
                max_score: Number.isFinite(maxScore) && maxScore > 0 ? maxScore : 100,
              });
            }
          }
          if (!cancelled) {
            setItems(flat);
            if (flat.length > 0) {
              setSelectedItemId(String(flat[0].item_id));
              setPerfectScore(String(flat[0].max_score));
            }
          }
        } catch {
          // 항목 목록 조회 실패 시 기본값 유지
        } finally {
          if (!cancelled) setIsLoadingItems(false);
        }
      })();
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [year]);

  const currentItem = useMemo(
    () => items.find((i) => String(i.item_id) === selectedItemId) ?? null,
    [items, selectedItemId],
  );

  function handleFileSelect(selected: File | null) {
    setError(null);
    if (!selected) {
      setFile(null);
      return;
    }
    if (!selected.name.toLowerCase().endsWith(".xlsx")) {
      setFile(null);
      setError(".xlsx 형식의 Excel 파일만 업로드할 수 있습니다.");
      return;
    }
    if (selected.size > 2 * 1024 * 1024) {
      setFile(null);
      setError("파일 크기는 2MB 이하여야 합니다.");
      return;
    }
    setFile(selected);
  }

  async function handlePreview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || isBusy) return;
    setIsBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await neisExcelApi.previewAttendance(file, semester, year);
      setPreview(res);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "출결상황 미리보기 분석 중 오류가 발생했습니다.",
      );
    } finally {
      setIsBusy(false);
    }
  }

  async function handleConfirm() {
    if (!preview || isBusy) return;
    setError(null);

    if (scoreMode === "PERFECT_OR_DEDUCT") {
      const itemId = Number(selectedItemId);
      const pScore = Number(perfectScore);
      const aPen = Number(absencePenalty);
      const lPen = Number(latePenalty);
      if (!Number.isInteger(itemId) || itemId <= 0) {
        setError("연동할 인증제 항목을 선택해 주세요.");
        return;
      }
      if (!Number.isFinite(pScore) || pScore < 0) {
        setError("만점(perfect_score)을 0 이상의 숫자로 입력해 주세요.");
        return;
      }
      if (!Number.isFinite(aPen) || aPen < 0 || !Number.isFinite(lPen) || lPen < 0) {
        setError("감점 값은 0 이상의 숫자여야 합니다.");
        return;
      }
    }

    setIsBusy(true);
    try {
      const res = await neisExcelApi.confirmAttendance({
        preview_token: preview.preview_token,
        score_mode: scoreMode,
        item_id: scoreMode === "PERFECT_OR_DEDUCT" ? Number(selectedItemId) : null,
        perfect_score: scoreMode === "PERFECT_OR_DEDUCT" ? Number(perfectScore) : null,
        unexcused_absence_penalty:
          scoreMode === "PERFECT_OR_DEDUCT" ? Number(absencePenalty) : 0,
        unexcused_late_penalty: scoreMode === "PERFECT_OR_DEDUCT" ? Number(latePenalty) : 0,
      });
      setResult(res);
      onImported?.(res);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "출결상황 저장 중 오류가 발생했습니다.",
      );
    } finally {
      setIsBusy(false);
    }
  }

  function resetAll() {
    setPreview(null);
    setResult(null);
    setFile(null);
    setError(null);
  }

  const pNum = Number(perfectScore) || 0;
  const aNum = Number(absencePenalty) || 0;
  const lNum = Number(latePenalty) || 0;
  const maxCap = currentItem?.max_score ?? pNum;

  return (
    <dialog
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="neis-att-title"
      aria-describedby="neis-att-desc"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
      className="m-auto w-full max-w-[820px] max-h-[calc(100dvh-48px)] flex flex-col overflow-y-auto bg-surface-container-high text-on-surface shadow-xl rounded-[28px] p-gutter-lg gap-gutter-md animate-dialog-in backdrop:bg-black/[0.32]"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs min-w-0">
          <h1 id="neis-att-title" className="font-headline text-headline-md text-on-surface">
            NEIS 출결상황 일괄 반영
          </h1>
          <p id="neis-att-desc" className="font-body text-body-sm text-on-surface-variant">
            학교생활기록부 출결상황(.xlsx)을 업로드해 {year}학년도 출결 현황을 저장하고, 선택 시
            인증제 점수를 자동 반영합니다.
          </p>
        </div>
        <button
          type="button"
          onClick={handleClose}
          aria-label="닫기"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full text-on-surface-variant hover:bg-surface-container-highest shrink-0"
        >
          <Icon name="close" className="text-[20px]" />
        </button>
      </header>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
        >
          <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
          <span className="min-w-0 break-words">{error}</span>
        </div>
      ) : null}

      {result ? (
        <div className="flex flex-col gap-gutter-md">
          <div className="rounded-md bg-success-container/50 px-gutter-md py-gutter-sm flex flex-wrap items-center gap-gutter-xs font-body text-body-sm tabular-nums">
            <Icon name="check_circle" className="text-[18px] text-success shrink-0" />
            <strong className="text-on-success-container">
              {result.year}학년도 {result.semester}학기 출결 반영 완료
            </strong>
            <Badge tone="success">저장 {result.saved_count}명</Badge>
            <Badge tone="info">점수 부여 {result.granted_count}건</Badge>
            {result.grant_failed_count > 0 ? (
              <Badge tone="error">점수 오류 {result.grant_failed_count}건</Badge>
            ) : null}
          </div>
          {result.grant_errors.length > 0 ? (
            <div className="rounded-md bg-surface-container-lowest border border-outline-variant/40 overflow-x-auto max-h-52 overflow-y-auto">
              <table className="w-full border-collapse text-left">
                <thead className="bg-surface-container-low/70 border-b border-outline-variant/40">
                  <tr>
                    <th className="px-gutter-md py-gutter-xs font-label text-label-md text-on-surface-variant">
                      학생 ID
                    </th>
                    <th className="px-gutter-md py-gutter-xs font-label text-label-md text-on-surface-variant">
                      오류 사유
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/30">
                  {result.grant_errors.map((err, idx) => (
                    <tr key={`${err.student_id}-${idx}`}>
                      <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm tabular-nums">
                        {err.student_id}
                      </td>
                      <td className="px-gutter-md py-gutter-sm font-body text-body-sm text-error">
                        {err.reason}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
            <Button variant="secondary" size="compact" pill onClick={resetAll}>
              다른 파일 올리기
            </Button>
            <Button variant="primary" size="md" pill onClick={handleClose}>
              확인
            </Button>
          </footer>
        </div>
      ) : !preview ? (
        <form
          aria-busy={isBusy}
          onSubmit={(e) => void handlePreview(e)}
          className="flex flex-col gap-gutter-md"
        >
          <div className="grid sm:grid-cols-3 gap-gutter-md items-end">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="neis-att-semester" className="font-label text-label-md text-on-surface">
                학기
              </label>
              <select
                id="neis-att-semester"
                value={semester}
                onChange={(e) => setSemester(Number(e.target.value) === 2 ? 2 : 1)}
                className="w-full min-h-11 px-gutter-md rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm"
              >
                <option value={1}>1학기</option>
                <option value={2}>2학기</option>
              </select>
            </div>
            <div className="sm:col-span-2 flex flex-col gap-gutter-xs">
              <label htmlFor="neis-att-file" className="font-label text-label-md text-on-surface">
                NEIS 출결상황 (.xlsx, 최대 2MB)
              </label>
              <FilePicker
                id="neis-att-file"
                accept=".xlsx"
                file={file}
                onChange={handleFileSelect}
                placeholder="학교생활기록부 출결상황(.xlsx)을 선택하세요"
                hint="최대 2MB"
              />
            </div>
          </div>
          <div
            role="note"
            className="rounded-md bg-info-container/60 px-gutter-md py-gutter-sm font-body text-body-sm text-on-info-container"
          >
            미리보기 단계에서는 DB에 저장하지 않습니다. 학생별 출결 수치를 확인한 뒤 출결 기록만
            저장하거나 미인정 기준 점수를 연동해 반영할 수 있습니다.
          </div>
          <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
            <Button variant="text" size="compact" pill onClick={handleClose}>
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
              {isBusy ? "분석 중..." : "미리보기 분석"}
            </Button>
          </footer>
        </form>
      ) : (
        <div aria-busy={isBusy} className="flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-xs rounded-md bg-surface-container-low px-gutter-md py-gutter-sm tabular-nums">
            <Badge tone="serenity">
              {preview.year}학년도 {preview.semester}학기 · {preview.grade}학년 {preview.class_no}반
            </Badge>
            <Badge tone="success">매칭 {preview.matched_count}명</Badge>
            <Badge tone={preview.unmatched_count > 0 ? "warning" : "pending"}>
              미매칭 {preview.unmatched_count}명
            </Badge>
            <button
              type="button"
              onClick={resetAll}
              className="ml-auto font-label text-label-md text-primary hover:underline"
            >
              파일 변경
            </button>
          </div>

          <div className="rounded-md bg-surface-container-lowest border border-outline-variant/40 overflow-x-auto max-h-60 overflow-y-auto">
            <table className="w-full border-collapse text-left">
              <thead className="sticky top-0 bg-surface-container-low border-b border-outline-variant/40">
                <tr>
                  <th className="px-gutter-sm py-gutter-xs font-label text-label-md text-on-surface-variant">
                    번호
                  </th>
                  <th className="px-gutter-sm py-gutter-xs font-label text-label-md text-on-surface-variant">
                    이름
                  </th>
                  <th className="px-gutter-sm py-gutter-xs font-label text-label-md text-on-surface-variant text-right">
                    수업일수
                  </th>
                  <th className="px-gutter-sm py-gutter-xs font-label text-label-md text-on-surface-variant text-right">
                    미인정 결/지/조/결
                  </th>
                  <th className="px-gutter-sm py-gutter-xs font-label text-label-md text-on-surface-variant text-right">
                    질병/기타 합계
                  </th>
                  {scoreMode === "PERFECT_OR_DEDUCT" ? (
                    <th className="px-gutter-sm py-gutter-xs font-label text-label-md text-on-surface-variant text-right">
                      예상 점수
                    </th>
                  ) : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30 tabular-nums">
                {preview.items.map((item) => {
                  const unexcusedLateSum =
                    item.tardy_unexcused + item.early_leave_unexcused + item.result_unexcused;
                  const nonUnexcusedSum =
                    item.absence_illness +
                    item.absence_other +
                    item.tardy_illness +
                    item.tardy_other +
                    item.early_leave_illness +
                    item.early_leave_other +
                    item.result_illness +
                    item.result_other;
                  const predicted = round2(
                    Math.min(
                      Math.max(pNum - item.absence_unexcused * aNum - unexcusedLateSum * lNum, 0),
                      maxCap > 0 ? maxCap : pNum,
                    ),
                  );
                  return (
                    <tr key={item.student_id}>
                      <td className="px-gutter-sm py-gutter-sm font-mono text-mono-sm">
                        {item.number}
                      </td>
                      <td className="px-gutter-sm py-gutter-sm font-body text-body-sm text-on-surface">
                        {item.name}
                      </td>
                      <td className="px-gutter-sm py-gutter-sm font-body text-body-sm text-right">
                        {item.school_days}
                      </td>
                      <td className="px-gutter-sm py-gutter-sm font-mono text-mono-sm text-right">
                        {item.absence_unexcused} / {item.tardy_unexcused} /{" "}
                        {item.early_leave_unexcused} / {item.result_unexcused}
                      </td>
                      <td className="px-gutter-sm py-gutter-sm font-body text-body-sm text-right text-on-surface-variant">
                        {nonUnexcusedSum}
                      </td>
                      {scoreMode === "PERFECT_OR_DEDUCT" ? (
                        <td className="px-gutter-sm py-gutter-sm font-title text-title-md text-primary text-right">
                          {predicted}점
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {preview.unmatched.length > 0 ? (
            <div className="rounded-md bg-warning-container/60 px-gutter-md py-gutter-sm font-body text-body-sm text-on-warning-container">
              <strong>미매칭 학생 {preview.unmatched.length}명:</strong>{" "}
              {preview.unmatched
                .map((u) => `${u.grade}-${u.class_no} ${u.number}번 ${u.name}(${u.reason})`)
                .join(", ")}
            </div>
          ) : null}

          <div className="rounded-md bg-surface-container-low p-gutter-md flex flex-col gap-gutter-sm">
            <span className="font-label text-label-md text-on-surface">
              인증제 항목 점수 연동 (선택)
            </span>
            <div className="flex flex-wrap gap-gutter-md">
              <label className="inline-flex items-center gap-gutter-xs font-body text-body-sm cursor-pointer">
                <input
                  type="radio"
                  name="att-score-mode"
                  checked={scoreMode === "NONE"}
                  onChange={() => setScoreMode("NONE")}
                  className="accent-primary"
                />
                출결 기록만 저장 (NONE)
              </label>
              <label className="inline-flex items-center gap-gutter-xs font-body text-body-sm cursor-pointer">
                <input
                  type="radio"
                  name="att-score-mode"
                  checked={scoreMode === "PERFECT_OR_DEDUCT"}
                  onChange={() => setScoreMode("PERFECT_OR_DEDUCT")}
                  className="accent-primary"
                />
                미인정 기준 점수 자동 반영 (PERFECT_OR_DEDUCT)
              </label>
            </div>

            {scoreMode === "PERFECT_OR_DEDUCT" ? (
              <div className="grid sm:grid-cols-4 gap-gutter-sm pt-gutter-xs">
                <label className="sm:col-span-4 flex flex-col gap-1 font-label text-label-sm">
                  연동 평가 항목 (item_id)
                  <select
                    value={selectedItemId}
                    disabled={isLoadingItems || items.length === 0}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSelectedItemId(nextId);
                      const found = items.find((i) => String(i.item_id) === nextId);
                      if (found) setPerfectScore(String(found.max_score));
                    }}
                    className="min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm disabled:bg-surface-container"
                  >
                    {isLoadingItems ? (
                      <option value="">항목 불러오는 중...</option>
                    ) : items.length === 0 ? (
                      <option value="">조회된 항목이 없습니다</option>
                    ) : (
                      items.map((item) => (
                        <option key={item.item_id} value={item.item_id}>
                          {item.label}
                        </option>
                      ))
                    )}
                  </select>
                </label>
                <label className="flex flex-col gap-1 font-label text-label-sm">
                  만점 (perfect_score)
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={perfectScore}
                    onChange={(e) => setPerfectScore(e.target.value)}
                    className="min-h-9 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1 font-label text-label-sm">
                  미인정 결석 감점
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={absencePenalty}
                    onChange={(e) => setAbsencePenalty(e.target.value)}
                    className="min-h-9 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest tabular-nums"
                  />
                </label>
                <label className="sm:col-span-2 flex flex-col gap-1 font-label text-label-sm">
                  미인정 지각·조퇴·결과 감점
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={latePenalty}
                    onChange={(e) => setLatePenalty(e.target.value)}
                    className="min-h-9 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest tabular-nums"
                  />
                </label>
              </div>
            ) : null}
          </div>

          <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
            <Button variant="text" size="compact" pill onClick={handleClose}>
              취소
            </Button>
            <Button
              variant="primary"
              size="md"
              pill
              disabled={isBusy || preview.matched_count === 0}
              onClick={() => void handleConfirm()}
              className="gap-gutter-sm"
            >
              <Icon name="save" className="text-[18px]" />
              {isBusy
                ? "저장 중..."
                : scoreMode === "PERFECT_OR_DEDUCT"
                  ? "출결 저장 및 점수 반영"
                  : "출결 기록 저장"}
            </Button>
          </footer>
        </div>
      )}
    </dialog>
  );
}

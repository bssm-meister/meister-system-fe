"use client";

import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";
import {
  ApiError,
  criteriaApi,
  submissionsApi,
  useAcademicYear,
} from "@/lib/api";

type ExcelGrantError = {
  row: number;
  student_id?: number | null;
  reason: string;
};

type ExcelGrantResult = {
  total_rows: number;
  success_count: number;
  error_count: number;
  errors: ExcelGrantError[];
};

type FlatItem = {
  item_id: number;
  label: string;
};

export type SubmissionExcelImportDialogProps = {
  onClose?: () => void;
  onImported?: (result: ExcelGrantResult) => void;
};

/**
 * SUB-13: 실적 Excel 일괄 업로드 다이얼로그.
 * - registry.ts 등록 모드 및 인라인 controlled 모드(onClose 전달)를 모두 지원한다.
 * - 실제 BE 계약(POST /submissions/excel): multipart { file (.xlsx, <=2MB, student_id/score 컬럼), item_id, year? }
 * - 주의: 서버 측 dry_run 미리보기를 지원하지 않으므로 업로드 시 즉시 반영된다.
 */
export default function SubmissionExcelImportDialog({
  onClose,
  onImported,
}: SubmissionExcelImportDialogProps = {}) {
  const dialog = useDialog();
  const { year } = useAcademicYear();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [items, setItems] = useState<FlatItem[]>([]);
  const [itemId, setItemId] = useState<string>("");
  const [manualItemId, setManualItemId] = useState<string>("");
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ExcelGrantResult | null>(null);
  const [isLoadingItems, setIsLoadingItems] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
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
          // BE GET /criteria returns list[CriteriaTreeArea] directly with `area_name`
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
              const itemName = String(item.name ?? `항목 #${id}`);
              flat.push({ item_id: id, label: `[${areaLabel}] ${itemName} (#${id})` });
            }
          }
          if (!cancelled) {
            setItems(flat);
            if (flat.length > 0) setItemId(String(flat[0].item_id));
          }
        } catch {
          // 항목 트리 조회 실패 시 수동 item_id 입력 사용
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

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const selected = event.target.files?.[0] ?? null;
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

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isUploading) return;
    setError(null);

    const resolvedItemId = Number(manualItemId.trim() || itemId);
    if (!Number.isInteger(resolvedItemId) || resolvedItemId <= 0) {
      setError("실적을 반영할 인증 항목(item_id)을 선택하거나 입력해 주세요.");
      return;
    }
    if (!file) {
      setError("업로드할 .xlsx 파일을 선택해 주세요.");
      return;
    }

    setIsUploading(true);
    try {
      const res = (await submissionsApi.importExcel(file, {
        item_id: resolvedItemId,
        year,
      })) as ExcelGrantResult;
      setResult(res);
      onImported?.(res);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "실적 Excel 일괄 업로드 중 오류가 발생했습니다.",
      );
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="sub-excel-title"
      aria-describedby="sub-excel-desc"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
      className="m-auto w-full max-w-[680px] max-h-[calc(100dvh-48px)] flex flex-col overflow-y-auto bg-surface-container-high text-on-surface shadow-xl rounded-[28px] p-gutter-lg gap-gutter-md animate-dialog-in backdrop:bg-black/[0.32]"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs min-w-0">
          <h1 id="sub-excel-title" className="font-headline text-headline-md text-on-surface">
            실적 Excel 일괄 업로드 (SUB-13)
          </h1>
          <p id="sub-excel-desc" className="font-body text-body-sm text-on-surface-variant">
            {year}학년도 인증 항목에 학생 실적을 일괄 등록합니다. (필수 열: student_id, score ·
            최대 500행 / 2MB)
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
          <div className="flex flex-wrap items-center gap-gutter-xs">
            <Badge tone="pending" className="tabular-nums">
              전체 {result.total_rows}행
            </Badge>
            <Badge tone="success" className="tabular-nums">
              반영 성공 {result.success_count}
            </Badge>
            <Badge tone={result.error_count > 0 ? "error" : "pending"} className="tabular-nums">
              오류 {result.error_count}
            </Badge>
          </div>
          {result.errors.length > 0 ? (
            <div className="rounded-md bg-surface-container-lowest border border-outline-variant/40 overflow-x-auto max-h-60 overflow-y-auto">
              <table className="w-full border-collapse text-left">
                <thead className="bg-surface-container-low/70 border-b border-outline-variant/40">
                  <tr>
                    <th className="px-gutter-md py-gutter-xs font-label text-label-md text-on-surface-variant">
                      행
                    </th>
                    <th className="px-gutter-md py-gutter-xs font-label text-label-md text-on-surface-variant">
                      학생 ID
                    </th>
                    <th className="px-gutter-md py-gutter-xs font-label text-label-md text-on-surface-variant">
                      오류 사유
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/30">
                  {result.errors.map((err, idx) => (
                    <tr key={`${err.row}-${idx}`}>
                      <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm tabular-nums">
                        {err.row}
                      </td>
                      <td className="px-gutter-md py-gutter-sm font-body text-body-sm tabular-nums">
                        {err.student_id ?? "—"}
                      </td>
                      <td className="px-gutter-md py-gutter-sm font-body text-body-sm text-error">
                        {err.reason}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="rounded-md bg-success-container/50 px-gutter-md py-gutter-sm font-body text-body-sm text-on-success-container">
              모든 행이 오류 없이 반영되었습니다.
            </div>
          )}
          <footer className="flex items-center justify-end gap-gutter-sm">
            <Button variant="secondary" size="compact" pill onClick={() => setResult(null)}>
              추가 업로드
            </Button>
            <Button variant="primary" size="md" pill onClick={handleClose}>
              확인
            </Button>
          </footer>
        </div>
      ) : (
        <form
          aria-busy={isUploading}
          onSubmit={(e) => void handleSubmit(e)}
          className="flex flex-col gap-gutter-md"
        >
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="sub-excel-item" className="font-label text-label-md text-on-surface">
              인증 항목 선택
            </label>
            <select
              id="sub-excel-item"
              value={itemId}
              disabled={isLoadingItems || items.length === 0}
              onChange={(e) => setItemId(e.target.value)}
              className="w-full min-h-11 px-gutter-md rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md disabled:bg-surface-container"
            >
              {isLoadingItems ? (
                <option value="">항목 목록 불러오는 중...</option>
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
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="sub-excel-manual" className="font-label text-label-md text-on-surface">
              항목 ID 직접 입력 (선택, 입력 시 우선 적용)
            </label>
            <input
              id="sub-excel-manual"
              type="number"
              min={1}
              value={manualItemId}
              onChange={(e) => setManualItemId(e.target.value)}
              placeholder="예: 12"
              className="w-full min-h-10 px-gutter-md rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md tabular-nums"
            />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="sub-excel-file" className="font-label text-label-md text-on-surface">
              Excel 파일 (.xlsx)
            </label>
            <input
              id="sub-excel-file"
              type="file"
              accept=".xlsx"
              onChange={handleFileChange}
              className="w-full min-h-11 px-gutter-md py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm"
            />
            {file ? (
              <span className="font-label text-label-md text-primary tabular-nums">
                선택됨: {file.name} ({Math.ceil(file.size / 1024)} KB)
              </span>
            ) : null}
          </div>
          <div
            role="note"
            className="rounded-md bg-warning-container/60 px-gutter-md py-gutter-sm font-body text-body-sm text-on-warning-container"
          >
            서버 API는 별도 사전 미리보기(dry-run)를 지원하지 않습니다. 업로드 시 수식 없는
            <code>student_id</code>, <code>score</code> 행이 즉시 반영되며, 행별 오류가 있는 항목만
            건너뛰고 결과에 표시됩니다.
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
              disabled={isUploading || !file}
              className="gap-gutter-sm"
            >
              <Icon name="upload_file" className="text-[18px]" />
              {isUploading ? "업로드 중..." : "업로드 및 즉시 반영"}
            </Button>
          </footer>
        </form>
      )}
    </dialog>
  );
}

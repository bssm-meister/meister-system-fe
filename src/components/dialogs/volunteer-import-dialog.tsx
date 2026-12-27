"use client";

import { useRef, useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { ApiError, volunteerApi } from "@/lib/api";
import type { VolunteerImportPreview } from "@/lib/api/endpoints/volunteer";

export type VolunteerImportDialogData = {
  onSaved?: (appliedCount: number) => void;
};

export default function VolunteerImportDialog() {
  const { close } = useDialog();
  const data = useDialogData<VolunteerImportDialogData>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [sourceType, setSourceType] = useState<"1365" | "NEIS">("1365");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<VolunteerImportPreview | null>(null);
  const [skipErrors, setSkipErrors] = useState(true);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runPreview(file: File, source: "1365" | "NEIS") {
    setError(null);
    setPreview(null);
    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      setError("확장자가 .xlsx인 Excel 파일만 업로드할 수 있습니다.");
      return;
    }
    setIsPreviewing(true);
    try {
      const result = await volunteerApi.uploadExcel(file, source);
      setPreview(result);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "엑셀 파일 검증 중 오류가 발생했습니다. 파일 형식을 확인해 주세요.",
      );
    } finally {
      setIsPreviewing(false);
    }
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setSelectedFile(file);
    if (file) {
      void runPreview(file, sourceType);
    } else {
      setPreview(null);
    }
  }

  function handleSourceChange(index: number) {
    const next: "1365" | "NEIS" = index === 1 ? "NEIS" : "1365";
    setSourceType(next);
    if (selectedFile) {
      void runPreview(selectedFile, next);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!preview || isConfirming || isPreviewing) return;
    setError(null);

    if (preview.error_rows_count > 0 && !skipErrors) {
      setError("오류 행을 수정해 다시 업로드하거나, 오류 건너뛰기를 선택해 주세요.");
      return;
    }
    if (preview.valid_rows_count === 0) {
      setError("반영할 수 있는 정상 행이 없습니다.");
      return;
    }

    setIsConfirming(true);
    try {
      const result = await volunteerApi.confirmExcel({
        preview_token: preview.preview_token,
        skip_errors: skipErrors,
      });
      data.onSaved?.(result.applied_count);
      close();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "일괄 반영 중 오류가 발생했습니다. 미리보기를 다시 수행해 주세요.",
      );
    } finally {
      setIsConfirming(false);
    }
  }

  const busy = isPreviewing || isConfirming;

  return (
    <DialogFrame
      labelledBy="vol-excel-title"
      describedBy="vol-excel-desc"
      className="max-w-[760px]"
    >
      <DialogHeader
        titleId="vol-excel-title"
        title="봉사시간 Excel 일괄 업로드"
        descriptionId="vol-excel-desc"
        description="업로드한 엑셀(.xlsx)을 검증해 반영 가능한 행과 오류 행을 구분합니다"
      />
      <form
        aria-busy={busy}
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
        <fieldset disabled={busy} className="contents">
          <SegmentedControl
            label="연동 양식"
            size="lg"
            defaultIndex={0}
            items={[{ label: "1365" }, { label: "NEIS" }]}
            onChange={handleSourceChange}
          />
          <div className="rounded-md bg-surface-container-low px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-sm min-w-0">
              <div className="w-9 h-9 rounded-sm bg-success-container text-on-success-container flex items-center justify-center shrink-0">
                <Icon name="table_view" className="text-[18px]" />
              </div>
              <span className="font-title text-title-md text-on-surface tabular-nums truncate">
                {selectedFile
                  ? `${selectedFile.name}${preview ? ` · ${preview.total_rows}행` : ""}`
                  : "업로드할 .xlsx 파일을 선택해 주세요"}
              </span>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx"
              onChange={handleFileChange}
              className="sr-only"
              aria-label="봉사시간 엑셀 파일 선택"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="font-label text-label-md text-primary hover:underline shrink-0 whitespace-nowrap"
            >
              {selectedFile ? "파일 변경" : "파일 선택"}
            </button>
          </div>
          <div
            role="note"
            className="rounded-md bg-info-container/60 text-on-info-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm"
          >
            <Icon name="info" className="text-[18px] text-info shrink-0 mt-0.5" />
            <div className="flex flex-col gap-1 font-body text-body-sm text-pretty">
              <p>
                활동일은 <strong className="font-mono">YYYY-MM-DD</strong> 형식으로 정규화해 입력해
                주세요. 학생 매칭은 학번 추측 없이 <strong className="font-mono">student_uid</strong>
                로만 수행됩니다.
              </p>
              <p>
                {sourceType === "NEIS" ? (
                  <>
                    <strong>NEIS</strong> 선택 시 표준 교환 템플릿과 실제 NEIS{" "}
                    <strong>「학교생활기록부 봉사활동상황」</strong> <span className="font-mono">.xlsx</span>{" "}
                    내보내기 파일을 자동으로 감지해 파싱합니다 (수동 열 변환 불필요).
                  </>
                ) : (
                  <>
                    표준 교환 템플릿 및 실제 NEIS <strong>「학교생활기록부 봉사활동상황」</strong>{" "}
                    <span className="font-mono">.xlsx</span> 파일(NEIS 선택 시)은 수동 열 변환 없이
                    자동으로 감지·파싱됩니다.
                  </>
                )}
              </p>
            </div>
          </div>
          {isPreviewing ? (
            <p className="font-body text-body-sm text-on-surface-variant">파일을 검증하는 중입니다...</p>
          ) : null}
          {preview ? (
            <>
              <div className="flex flex-wrap items-center gap-gutter-xs">
                <Badge tone="pending" className="tabular-nums">
                  전체 {preview.total_rows}행
                </Badge>
                <Badge tone="success" className="tabular-nums">
                  반영 가능 {preview.valid_rows_count}
                </Badge>
                <Badge tone="error" className="tabular-nums">
                  오류 {preview.error_rows_count}
                </Badge>
              </div>
              {preview.errors.length > 0 ? (
                <div className="border-t border-b border-outline-variant/40 overflow-hidden max-h-60 overflow-y-auto">
                  <table className="w-full border-collapse text-left">
                    <thead className="bg-surface-container-low/70 border-b border-outline-variant/40">
                      <tr>
                        <th
                          scope="col"
                          className="px-gutter-md py-gutter-xs font-label text-label-md text-on-surface-variant whitespace-nowrap"
                        >
                          행
                        </th>
                        <th
                          scope="col"
                          className="px-gutter-md py-gutter-xs font-label text-label-md text-on-surface-variant"
                        >
                          오류 사유
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant/30">
                      {preview.errors.map((item) => (
                        <tr key={`${item.row}-${item.reason}`}>
                          <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm text-on-surface-variant tabular-nums">
                            {item.row}
                          </td>
                          <td className="px-gutter-md py-gutter-sm font-body text-body-sm text-error">
                            {item.reason}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
              {preview.error_rows_count > 0 ? (
                <label className="inline-flex items-center gap-gutter-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={skipErrors}
                    onChange={(event) => setSkipErrors(event.target.checked)}
                    className="rounded border-outline-variant text-primary focus:ring-primary"
                  />
                  <span className="font-body text-body-md text-on-surface tabular-nums">
                    오류 {preview.error_rows_count}행은 건너뛰고 나머지만 반영
                  </span>
                </label>
              ) : null}
            </>
          ) : null}
        </fieldset>
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog disabled={busy}>
            취소
          </Button>
          <Button
            variant="primary"
            size="md"
            pill
            type="submit"
            disabled={busy || !preview || preview.valid_rows_count === 0}
            className="gap-gutter-sm"
          >
            <Icon name="upload_file" className="text-[18px]" />
            <span className="font-label text-label-lg tabular-nums">
              {isConfirming
                ? "반영 중..."
                : preview
                  ? `${preview.valid_rows_count}건 반영`
                  : "반영"}
            </span>
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

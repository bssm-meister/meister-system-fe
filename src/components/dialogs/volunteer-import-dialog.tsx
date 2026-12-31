"use client";

import { useState } from "react";
import { checkXlsxFile, ImportErrorTable } from "@/components/dialogs/import-parts";
import { ErrorNotice } from "@/components/ui/error-notice";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FilePicker } from "@/components/ui/file-picker";
import { Icon } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { ApiError, volunteerApi } from "@/lib/api";
import type { VolunteerImportPreview } from "@/lib/api/endpoints/volunteer";
import { notifyDataChanged } from "@/lib/data-events";

type SourceType = "1365" | "NEIS";

const SOURCES: Array<{ type: SourceType; label: string; guide: string }> = [
  {
    type: "1365",
    label: "1365 자원봉사포털",
    guide:
      "활동일은 2026-03-02처럼 적어야 합니다. 학번(또는 학년·반·번호)과 이름으로 학생을 교차 검증하며, 이메일 열이 있으면 보조 매칭에 사용합니다.",
  },
  {
    type: "NEIS",
    label: "나이스",
    guide:
      "나이스에서 받은 학교생활기록부 봉사활동상황 파일을 고치지 않고 그대로 올리면 됩니다.",
  },
];

export default function VolunteerImportDialog() {
  const [source, setSource] = useState(SOURCES[0]);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<VolunteerImportPreview | null>(null);
  const [skipErrors, setSkipErrors] = useState(true);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [appliedCount, setAppliedCount] = useState<number | null>(null);

  const isBusy = isPreviewing || isConfirming;

  async function runPreview(target: File, type: SourceType) {
    setError(null);
    setPreview(null);
    setIsPreviewing(true);
    try {
      setPreview(await volunteerApi.uploadExcel(target, type));
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "파일을 확인하지 못했습니다. 파일 종류를 맞게 골랐는지 확인해 주세요.",
      );
    } finally {
      setIsPreviewing(false);
    }
  }

  function handleFileChange(selected: File | null) {
    const problem = selected ? checkXlsxFile(selected, null) : null;
    setError(problem);
    setPreview(null);
    setFile(problem ? null : selected);
    if (selected && !problem) void runPreview(selected, source.type);
  }

  function handleSourceChange(index: number) {
    setSource(SOURCES[index]);
    if (file) void runPreview(file, SOURCES[index].type);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!preview || isBusy) return;
    setError(null);
    setIsConfirming(true);
    try {
      const result = await volunteerApi.confirmExcel({
        preview_token: preview.preview_token,
        skip_errors: skipErrors,
      });
      setAppliedCount(result.applied_count);
      notifyDataChanged("volunteer");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "봉사시간을 등록하지 못했습니다. 파일을 다시 확인한 뒤 시도해 주세요.",
      );
    } finally {
      setIsConfirming(false);
    }
  }

  // 결과 화면은 틀을 새로 만든다. 앞에서 입력한 내용 때문에 닫을 때 "저장하지 않고"를 묻지 않게 한다.
  if (appliedCount !== null) {
    return (
      <DialogFrame key="result" labelledBy="vol-excel-result-title" className="max-w-[560px]">
        <DialogHeader
          titleId="vol-excel-result-title"
          title={
            appliedCount > 0
              ? `봉사시간 ${appliedCount}건을 등록했습니다`
              : "등록된 봉사시간이 없습니다"
          }
          icon={appliedCount > 0 ? "check_circle" : "warning"}
          tone={appliedCount > 0 ? "success" : "warning"}
        />
        {preview && preview.error_rows_count > 0 ? (
          <p className="font-body text-body-md text-on-surface-variant tabular-nums">
            오류가 있던 {preview.error_rows_count}줄은 건너뛰었습니다.
          </p>
        ) : null}
        {preview && preview.errors.length > 0 ? (
          <ImportErrorTable
            subject="파일의 줄"
            rows={preview.errors.map((item) => ({
              name: `${item.row}번째 줄`,
              reason: item.reason,
            }))}
          />
        ) : null}
        <DialogFooter>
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
      labelledBy="vol-excel-title"
      describedBy="vol-excel-desc"
      busy={isBusy}
      className="max-w-[760px]"
    >
      <DialogHeader
        titleId="vol-excel-title"
        title="봉사활동상황 올리기"
        descriptionId="vol-excel-desc"
        description="학생별 봉사시간을 한 번에 등록합니다. 파일을 고르면 먼저 내용을 확인합니다."
      />
      <form
        aria-busy={isBusy}
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-gutter-md"
      >
        <fieldset disabled={isBusy} className="contents">
          <SegmentedControl
            label="파일을 받은 곳"
            size="lg"
            items={SOURCES.map(({ label }) => ({ label }))}
            onChange={handleSourceChange}
          />
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="vol-excel-file" className="font-label text-label-md text-on-surface">
              봉사활동 파일
            </label>
            <FilePicker
              id="vol-excel-file"
              accept=".xlsx"
              file={file}
              onChange={handleFileChange}
              disabled={isBusy}
              placeholder="봉사활동 파일 선택"
              hint=".xlsx"
            />
            <span className="font-body text-body-sm text-on-surface-variant">{source.guide}</span>
          </div>
          {error ? (
            <ErrorNotice
              onRetry={file && !preview ? () => void runPreview(file, source.type) : undefined}
            >
              {error}
            </ErrorNotice>
          ) : null}
          {isPreviewing ? (
            <p role="status" className="font-body text-body-sm text-on-surface-variant">
              파일을 확인하는 중입니다...
            </p>
          ) : null}
          {preview ? (
            <>
              <div className="flex flex-wrap items-center gap-gutter-xs tabular-nums">
                <Badge tone="pending">전체 {preview.total_rows}줄</Badge>
                <Badge tone="success">등록 가능 {preview.valid_rows_count}줄</Badge>
                <Badge tone={preview.error_rows_count > 0 ? "error" : "pending"}>
                  오류 {preview.error_rows_count}줄
                </Badge>
              </div>
              {preview.errors.length > 0 ? (
                <ImportErrorTable
                  subject="파일의 줄"
                  rows={preview.errors.map((item) => ({
                    name: `${item.row}번째 줄`,
                    reason: item.reason,
                  }))}
                />
              ) : null}
              {preview.valid_rows_count === 0 ? (
                <p className="font-body text-body-sm text-error">
                  등록할 수 있는 줄이 없습니다. 파일을 고친 뒤 다시 올려 주세요.
                </p>
              ) : preview.error_rows_count > 0 ? (
                <label className="inline-flex items-center gap-gutter-sm min-h-10 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={skipErrors}
                    onChange={(event) => setSkipErrors(event.target.checked)}
                    className="rounded-xs border-outline-variant text-primary focus:ring-primary"
                  />
                  <span className="font-body text-body-md text-on-surface tabular-nums">
                    오류 {preview.error_rows_count}줄은 건너뛰고 나머지만 등록
                  </span>
                </label>
              ) : null}
            </>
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
            disabled={
              isBusy ||
              !preview ||
              preview.valid_rows_count === 0 ||
              (preview.error_rows_count > 0 && !skipErrors)
            }
            className="gap-gutter-sm"
          >
            <Icon name="upload_file" className="text-[18px]" />
            {isConfirming
              ? "등록하는 중..."
              : preview
                ? `${preview.valid_rows_count}건 등록`
                : "등록"}
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

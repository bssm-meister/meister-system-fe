"use client";

import { useState } from "react";
import {
  checkXlsxFile,
  ImportErrorTable,
  ImportItemSelect,
  useImportItems,
  type ImportItem,
} from "@/components/dialogs/import-parts";
import { ErrorNotice } from "@/components/ui/error-notice";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FilePicker } from "@/components/ui/file-picker";
import { Icon } from "@/components/ui/icon";
import { ApiError, submissionsApi, useAcademicYear } from "@/lib/api";
import { notifyDataChanged } from "@/lib/data-events";

type SubmissionExcelImportDialogProps = {
  onClose: () => void;
};

type ImportResult = Awaited<ReturnType<typeof submissionsApi.importExcel>>;

/** 평가 항목 하나의 학생별 점수를 엑셀로 등록한다. 서버에 미리보기가 없어 올리면 바로 반영된다. */
export default function SubmissionExcelImportDialog({ onClose }: SubmissionExcelImportDialogProps) {
  const { year } = useAcademicYear();
  const itemSource = useImportItems(year);

  const [selectedItem, setSelectedItem] = useState<ImportItem | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleFileSelect(selected: File | null) {
    const problem = selected ? checkXlsxFile(selected) : null;
    setError(problem);
    setFile(problem ? null : selected);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isUploading || !selectedItem || !file) return;
    setError(null);
    setIsUploading(true);
    try {
      const res = await submissionsApi.importExcel(file, {
        item_id: Number(selectedItem.id),
        year,
      });
      setResult(res);
      if (res.success_count > 0) notifyDataChanged("submissions");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "점수를 등록하지 못했습니다.");
    } finally {
      setIsUploading(false);
    }
  }

  // 결과 화면은 틀을 새로 만든다. 앞에서 입력한 내용 때문에 닫을 때 "저장하지 않고"를 묻지 않게 한다.
  if (result) {
    const errors = result.errors ?? [];
    const hasProblem = result.error_count > 0 || result.success_count === 0;
    return (
      <DialogFrame
        key="result"
        labelledBy="sub-excel-result-title"
        describedBy="sub-excel-result-desc"
        onClose={onClose}
        className="max-w-[680px]"
      >
        <DialogHeader
          titleId="sub-excel-result-title"
          title={
            result.success_count === 0
              ? "등록된 점수가 없습니다"
              : hasProblem
                ? "일부 점수만 등록했습니다"
                : "점수를 모두 등록했습니다"
          }
          descriptionId="sub-excel-result-desc"
          description={`${year}학년도 · ${selectedItem?.label ?? ""}`}
          icon={hasProblem ? "warning" : "check_circle"}
          tone={hasProblem ? "warning" : "success"}
        />
        <div role="status" className="flex flex-wrap items-center gap-gutter-xs tabular-nums">
          <Badge tone="pending">전체 {result.total_rows}줄</Badge>
          <Badge tone="success">등록 {result.success_count}줄</Badge>
          <Badge tone={result.error_count > 0 ? "error" : "pending"}>
            실패 {result.error_count}줄
          </Badge>
        </div>
        {errors.length > 0 ? (
          <ImportErrorTable
            subject="파일의 줄"
            rows={errors.map((item) => ({ name: `${item.row}번째 줄`, reason: item.reason }))}
          />
        ) : null}
        <DialogFooter>
          <Button
            variant="secondary"
            size="compact"
            pill
            onClick={() => {
              setResult(null);
              setFile(null);
            }}
          >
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
      labelledBy="sub-excel-title"
      describedBy="sub-excel-desc"
      busy={isUploading}
      onClose={onClose}
      className="max-w-[680px]"
    >
      <DialogHeader
        titleId="sub-excel-title"
        title="실적 점수 올리기"
        descriptionId="sub-excel-desc"
        description={`평가 항목 하나를 골라 ${year}학년도 학생별 점수를 한 번에 등록합니다.`}
      />
      <form
        aria-busy={isUploading}
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-gutter-md"
      >
        {error ? <ErrorNotice>{error}</ErrorNotice> : null}
        <ImportItemSelect
          id="sub-excel-item"
          source={itemSource}
          value={selectedItem?.id ?? ""}
          onChange={setSelectedItem}
        />
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="sub-excel-file" className="font-label text-label-md text-on-surface">
            점수를 적은 파일
          </label>
          <FilePicker
            id="sub-excel-file"
            accept=".xlsx"
            file={file}
            onChange={handleFileSelect}
            disabled={isUploading}
            placeholder="실적 점수 파일 선택"
            hint=".xlsx · 최대 500명 · 최대 2MB"
          />
          <span className="font-body text-body-sm text-on-surface-variant">
            일괄 등록 화면의 &lsquo;실적 점수 양식&rsquo;을 받아 채운 파일을 올리세요. student_id
            칸에는 학번이 아니라 시스템 번호를 적습니다. 번호는 같은 화면의 &lsquo;학생 번호
            찾아보기&rsquo; 파일에 있습니다. 점수 칸에는 수식 대신 숫자를 적어야 합니다.
          </span>
        </div>
        <div
          role="note"
          className="rounded-md bg-warning-container/60 px-gutter-md py-gutter-sm font-body text-body-sm text-on-warning-container"
        >
          올리면 미리보기 없이 바로 점수로 등록됩니다. 잘못된 줄은 건너뛰고 결과에서 알려 드립니다.
        </div>
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button
            variant="primary"
            size="md"
            pill
            type="submit"
            disabled={isUploading || !file || !selectedItem}
            className="gap-gutter-sm"
          >
            <Icon name="upload_file" className="text-[18px]" />
            {isUploading ? "등록하는 중..." : `${year}학년도 점수로 등록`}
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

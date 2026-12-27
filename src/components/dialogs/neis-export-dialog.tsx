"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";
import {
  ApiError,
  apiGet,
  downloadWithTicket,
  useAcademicYear,
  type DownloadTicket,
} from "@/lib/api";

export type NeisExportDialogProps = {
  year?: number;
  grade?: number | "";
  onClose?: () => void;
};

/**
 * NEIS-04: 생기부 검토용 파일 내보내기 다이얼로그.
 * - registry.ts 등록 모드 및 인라인 controlled 모드(onClose 전달)를 모두 지원한다.
 * - 실제 BE 계약(GET /admin/neis/export-record): query = { year, grade? }
 */
export default function NeisExportDialog({
  year: propYear,
  grade: propGrade,
  onClose,
}: NeisExportDialogProps = {}) {
  const dialog = useDialog();
  const { year: activeYear, years } = useAcademicYear();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [selectedYear, setSelectedYear] = useState<number>(propYear ?? activeYear);
  const [grade, setGrade] = useState<number | "">(propGrade ?? "");
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClose = onClose ?? dialog.close;
  const yearOptions = years.includes(selectedYear) ? years : [selectedYear, ...years];

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (!el.open) el.showModal();
    return () => {
      if (el.open) el.close();
    };
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isDownloading) return;
    setError(null);
    setIsDownloading(true);
    try {
      const targetGrade = grade === "" ? undefined : grade;
      await downloadWithTicket(
        () =>
          apiGet<DownloadTicket>("/admin/neis/export-record", {
            year: selectedYear,
            grade: targetGrade,
          }),
        `neis_record_${selectedYear}${targetGrade ? `_g${targetGrade}` : ""}.xlsx`,
      );
      handleClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "생기부 검토용 파일 내보내기 중 오류가 발생했습니다.",
      );
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="neis-export-title"
      aria-describedby="neis-export-desc"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
      className="m-auto w-full max-w-[480px] max-h-[calc(100dvh-48px)] flex flex-col overflow-y-auto bg-surface-container-high text-on-surface shadow-xl rounded-[28px] p-gutter-lg gap-gutter-md animate-dialog-in backdrop:bg-black/[0.32]"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs min-w-0">
          <h1 id="neis-export-title" className="font-headline text-headline-md text-on-surface">
            생기부 검토용 내보내기 (NEIS)
          </h1>
          <p id="neis-export-desc" className="font-body text-body-sm text-on-surface-variant">
            1회용 다운로드 티켓을 발급받아 학교생활기록부 검토용 파일을 내려받습니다.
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
      <form
        aria-busy={isDownloading}
        onSubmit={(e) => void handleSubmit(e)}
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
        <div className="grid grid-cols-2 gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="neis-export-year" className="font-label text-label-md text-on-surface">
              학년도
            </label>
            <select
              id="neis-export-year"
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="w-full min-h-11 px-gutter-md rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md tabular-nums"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}학년도
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="neis-export-grade" className="font-label text-label-md text-on-surface">
              학년 범위
            </label>
            <select
              id="neis-export-grade"
              value={grade}
              onChange={(e) => setGrade(e.target.value ? Number(e.target.value) : "")}
              className="w-full min-h-11 px-gutter-md rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md"
            >
              <option value="">전체 학년</option>
              <option value={1}>1학년</option>
              <option value={2}>2학년</option>
              <option value={3}>3학년</option>
            </select>
          </div>
        </div>
        <div
          role="note"
          className="rounded-md bg-info-container/60 px-gutter-md py-gutter-sm font-body text-body-sm text-on-info-container"
        >
          담임 교사는 본인 담당 학급 범위만 추출되며, 관리자는 선택 학년(또는 전체)을 내려받을 수
          있습니다.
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
            disabled={isDownloading}
            className="gap-gutter-sm"
          >
            <Icon name="download" className="text-[18px]" />
            {isDownloading ? "다운로드 중..." : "파일 다운로드"}
          </Button>
        </footer>
      </form>
    </dialog>
  );
}

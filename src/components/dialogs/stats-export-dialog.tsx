"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";
import { RadioCard } from "@/components/ui/radio-card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { adminApi, ApiError, downloadWithTicket, useAcademicYear } from "@/lib/api";

type ExportFormat = "xlsx" | "pdf" | "csv";
const formats: Array<{ value: ExportFormat; label: string }> = [
  { value: "xlsx", label: "엑셀" },
  { value: "pdf", label: "PDF" },
  { value: "csv", label: "CSV" },
];

export default function StatsExportDialog() {
  const { close } = useDialog();
  const { year: activeYear, years } = useAcademicYear();

  const [scope, setScope] = useState<"school" | "grade">("school");
  const [selectedYear, setSelectedYear] = useState<number>(activeYear);
  const [grade, setGrade] = useState<number>(1);
  const [format, setFormat] = useState<ExportFormat>("xlsx");
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const yearOptions = years.includes(selectedYear) ? years : [selectedYear, ...years];

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isDownloading) return;
    setError(null);
    setIsDownloading(true);
    try {
      const targetGrade = scope === "grade" ? grade : undefined;
      const suffix = targetGrade ? `_${targetGrade}학년` : "";
      await downloadWithTicket(
        () =>
          adminApi.exportStats({
            year: selectedYear,
            grade: targetGrade,
            format,
          }),
        `인증통계_${selectedYear}학년도${suffix}.${format}`,
      );
      close();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "통계 파일을 내려받지 못했습니다.",
      );
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <DialogFrame
      confirmDiscard={false}
      labelledBy="stats-export-title"
      describedBy="stats-export-desc"
      busy={isDownloading}
      className="max-w-[520px]"
    >
      <DialogHeader
        titleId="stats-export-title"
        title="통계 내보내기"
        descriptionId="stats-export-desc"
        description="학년도와 범위를 골라 통계 파일을 내려받습니다"
      />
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
        <fieldset disabled={isDownloading} className="contents">
          <fieldset className="flex flex-col gap-gutter-xs">
            <legend className="font-label text-label-md text-on-surface mb-1">대상 범위</legend>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <RadioCard
                name="export-scope"
                value="school"
                label="학교 전체"
                checked={scope === "school"}
                onChange={() => setScope("school")}
              />
              <RadioCard
                name="export-scope"
                value="grade"
                label="학년별"
                checked={scope === "grade"}
                onChange={() => setScope("grade")}
              />
            </div>
          </fieldset>
          <div className="grid grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="export-year" className="font-label text-label-md text-on-surface">
                학년도
              </label>
              <select
                id="export-year"
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}학년도
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="export-grade" className="font-label text-label-md text-on-surface">
                학년
              </label>
              <select
                id="export-grade"
                disabled={scope !== "grade"}
                value={grade}
                onChange={(e) => setGrade(Number(e.target.value))}
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:bg-surface-container disabled:text-on-surface-variant disabled:cursor-not-allowed"
              >
                <option value={1}>1학년</option>
                <option value={2}>2학년</option>
                <option value={3}>3학년</option>
              </select>
            </div>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">파일 형식</span>
            <SegmentedControl
              label="파일 형식"
              defaultIndex={0}
              items={formats.map((f) => ({ label: f.label }))}
              onChange={(idx) => setFormat(formats[idx]?.value ?? "xlsx")}
            />
          </div>
          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
              <Icon name="download" className="text-[18px]" />
              {isDownloading ? "내려받는 중..." : "내려받기"}
            </Button>
          </DialogFooter>
        </fieldset>
      </form>
    </DialogFrame>
  );
}

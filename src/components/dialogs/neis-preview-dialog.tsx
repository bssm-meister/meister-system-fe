"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";
import {
  adminApi,
  ApiError,
  useAcademicYear,
} from "@/lib/api";
import type {
  NeisDiffStatus,
  NeisPreview,
  NeisPreviewItem,
  NeisPreviewSummary,
  NeisSyncedResult,
} from "@/lib/api/endpoints/admin";
import { cn } from "@/lib/cn";

export type NeisPreviewDialogData = {
  year?: number;
  grade?: number;
  classNo?: number;
  onSynced?: (result: NeisSyncedResult) => void;
};

const statusMeta: Record<NeisDiffStatus, { label: string; tone: BadgeTone }> = {
  NEW: { label: "신규", tone: "success" },
  CHANGED: { label: "변경", tone: "info" },
  MISMATCH: { label: "학번 불일치", tone: "warning" },
  UNCHANGED: { label: "그대로", tone: "pending" },
};

const sourceLabels: Record<NeisPreview["roster_source"], string> = {
  UPLOAD: "업로드 XLSX 비교",
  INBOX: "서버 명렬 파일 비교",
  DB_ONLY: "현재 DB 명렬만 표시",
};

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("파일을 읽지 못했습니다."));
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const comma = result.indexOf(",");
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.readAsDataURL(file);
  });
}

function formatCurrentSeat(item: NeisPreviewItem): string | null {
  const parts: string[] = [];
  if (item.current_grade && item.current_class_no && item.current_number) {
    parts.push(`${item.current_grade}-${item.current_class_no} ${item.current_number}번`);
  }
  if (item.current_name && item.current_name !== item.name) {
    parts.push(item.current_name);
  }
  return parts.length > 0 ? parts.join(" · ") : null;
}

export default function NeisPreviewDialog() {
  const data = useDialogData<NeisPreviewDialogData>({});
  const { close } = useDialog();
  const { year: activeYear } = useAcademicYear();

  const [year, setYear] = useState<number>(data.year ?? activeYear);
  const [grade, setGrade] = useState<number>(data.grade ?? 1);
  const [classNo, setClassNo] = useState<number>(data.classNo ?? 1);
  const [fileName, setFileName] = useState<string | null>(null);
  const [rosterBase64, setRosterBase64] = useState<string | null>(null);
  const [rosterSource, setRosterSource] = useState<NeisPreview["roster_source"] | null>(null);
  const [summary, setSummary] = useState<NeisPreviewSummary | null>(null);
  const [items, setItems] = useState<NeisPreviewItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPreview = useCallback(
    async (
      targetYear: number,
      targetGrade: number,
      targetClass: number,
      uploadedBase64: string | null,
    ) => {
      setIsLoading(true);
      setError(null);
      try {
        if (uploadedBase64) {
          const dryRun = await adminApi.neisSyncStudents({
            year: targetYear,
            grade: targetGrade,
            class_no: targetClass,
            dry_run: true,
            roster_base64: uploadedBase64,
          });
          setRosterSource("UPLOAD");
          setSummary(dryRun.summary ?? null);
          setItems(dryRun.items ?? []);
        } else {
          const preview = await adminApi.neisClassPreview(targetGrade, targetClass, {
            year: targetYear,
          });
          setRosterSource(preview.roster_source);
          setSummary(preview.summary);
          setItems(preview.items);
        }
      } catch (err) {
        setSummary(null);
        setItems([]);
        setRosterSource(null);
        setError(
          err instanceof ApiError ? err.message : "NEIS 학급 비교 결과를 불러오지 못했습니다.",
        );
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadPreview(data.year ?? activeYear, data.grade ?? 1, data.classNo ?? 1, null);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [activeYear, data.classNo, data.grade, data.year, loadPreview]);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      setError(".xlsx 형식의 명렬 파일만 업로드할 수 있습니다.");
      return;
    }
    if (file.size > 1_500_000) {
      setError("명렬 파일 크기는 1.5MB 이하여야 합니다.");
      return;
    }
    try {
      const b64 = await fileToBase64(file);
      setFileName(file.name);
      setRosterBase64(b64);
      await loadPreview(year, grade, classNo, b64);
    } catch (err) {
      setError(err instanceof Error ? err.message : "파일 처리 중 오류가 발생했습니다.");
    }
  }

  async function handleClearFile() {
    setFileName(null);
    setRosterBase64(null);
    await loadPreview(year, grade, classNo, null);
  }

  async function handleSync() {
    if (isSyncing) return;
    setIsSyncing(true);
    setError(null);
    try {
      const synced = await adminApi.neisSyncStudents({
        year,
        grade,
        class_no: classNo,
        dry_run: false,
        roster_base64: rosterBase64 ?? undefined,
      });
      data.onSynced?.(synced);
      close();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "학생 명렬 동기화에 실패했습니다.");
    } finally {
      setIsSyncing(false);
    }
  }

  const canSync =
    !isLoading &&
    !isSyncing &&
    (rosterSource === "UPLOAD" || rosterSource === "INBOX") &&
    ((summary?.new_count ?? 0) > 0 || (summary?.changed_count ?? 0) > 0);

  return (
    <DialogFrame
      labelledBy="neis-preview-title"
      describedBy="neis-preview-desc"
      className="max-w-[840px]"
    >
      <DialogHeader
        titleId="neis-preview-title"
        title="NEIS 학급 미리보기"
        descriptionId="neis-preview-desc"
        description={`${year}학년도 ${grade}학년 ${classNo}반 · ${summary ? `${summary.total}명` : "조회중"}${rosterSource ? ` (${sourceLabels[rosterSource]})` : ""}`}
      />
      <div className="flex flex-wrap items-end gap-gutter-sm">
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="neis-pv-year" className="font-label text-label-md text-on-surface">
            학년도
          </label>
          <input
            id="neis-pv-year"
            type="number"
            min={2000}
            max={2100}
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="w-24 min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md tabular-nums"
          />
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="neis-pv-grade" className="font-label text-label-md text-on-surface">
            학년
          </label>
          <select
            id="neis-pv-grade"
            value={grade}
            onChange={(e) => setGrade(Number(e.target.value))}
            className="min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md"
          >
            <option value={1}>1학년</option>
            <option value={2}>2학년</option>
            <option value={3}>3학년</option>
          </select>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="neis-pv-class" className="font-label text-label-md text-on-surface">
            반
          </label>
          <input
            id="neis-pv-class"
            type="number"
            min={1}
            max={127}
            value={classNo}
            onChange={(e) => setClassNo(Number(e.target.value))}
            className="w-20 min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md tabular-nums"
          />
        </div>
        <Button
          variant="secondary"
          size="compact"
          disabled={isLoading || isSyncing}
          onClick={() => void loadPreview(year, grade, classNo, rosterBase64)}
        >
          <Icon name="refresh" className="text-[18px]" />
          다시 비교
        </Button>
        <label className="ml-auto inline-flex items-center gap-gutter-xs min-h-10 px-gutter-md rounded-md bg-primary-soft text-primary font-label text-label-md cursor-pointer hover:bg-primary/15">
          <Icon name="upload_file" className="text-[18px]" />
          <span>{fileName ? "XLSX 변경" : "명렬 XLSX 비교"}</span>
          <input
            type="file"
            accept=".xlsx"
            className="sr-only"
            onChange={(e) => void handleFileChange(e)}
          />
        </label>
        {fileName ? (
          <button
            type="button"
            onClick={() => void handleClearFile()}
            className="font-label text-label-md text-on-surface-variant hover:text-error"
          >
            {fileName} ×
          </button>
        ) : null}
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
        >
          <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
          <span className="min-w-0 break-words">{error}</span>
        </div>
      ) : null}

      {summary ? (
        <div className="flex flex-wrap items-center gap-gutter-xs">
          <Badge tone="pending" className="tabular-nums">
            전체 {summary.total}
          </Badge>
          <Badge tone="success" className="tabular-nums">
            신규 {summary.new_count}
          </Badge>
          <Badge tone="info" className="tabular-nums">
            변경 {summary.changed_count}
          </Badge>
          <Badge tone="warning" className="tabular-nums">
            학번 불일치 {summary.mismatch_count}
          </Badge>
          <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-sm bg-surface-container-lowest text-on-surface-variant border border-outline-variant/40">
            <span className="font-label text-label-md tabular-nums">
              그대로 {summary.unchanged_count}
            </span>
          </span>
        </div>
      ) : null}

      {rosterSource === "DB_ONLY" ? (
        <div
          role="note"
          className="rounded-md bg-info-container/60 px-gutter-md py-gutter-sm font-body text-body-sm text-on-info-container"
        >
          서버 명렬 파일이 없어 현재 DB 학생 목록을 표시 중입니다. 비교·동기화를 위해 명렬 XLSX를
          업로드해 주세요.
        </div>
      ) : null}

      <div className="rounded-md bg-surface-container-lowest border border-outline-variant/40 overflow-x-auto max-h-80 overflow-y-auto">
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 bg-surface-container-low border-b border-outline-variant/40">
            <tr>
              <th className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant w-16">
                번호
              </th>
              <th className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant">
                이름
              </th>
              <th className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant">
                고유키 / 아이디
              </th>
              <th className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant">
                변경·사유
              </th>
              <th className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant text-right">
                상태
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/30">
            {isLoading ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-gutter-md py-gutter-lg text-center font-body text-body-md text-on-surface-variant"
                >
                  명렬 비교 데이터를 불러오는 중입니다...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-gutter-md py-gutter-lg text-center font-body text-body-md text-on-surface-variant"
                >
                  비교할 학생 데이터가 없습니다.
                </td>
              </tr>
            ) : (
              items.map((item) => {
                const meta = statusMeta[item.status] ?? statusMeta.UNCHANGED;
                const currentInfo = formatCurrentSeat(item);
                return (
                  <tr
                    key={`${item.student_uid}-${item.id}-${item.number}`}
                    className={cn(item.status === "MISMATCH" && "bg-warning-container/20")}
                  >
                    <td className="px-gutter-md py-gutter-sm font-body text-body-md text-on-surface-variant tabular-nums">
                      {String(item.number).padStart(2, "0")}
                    </td>
                    <td className="px-gutter-md py-gutter-sm font-label text-label-lg text-on-surface whitespace-nowrap">
                      {item.name}
                    </td>
                    <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm text-on-surface tabular-nums whitespace-nowrap">
                      {item.student_uid} · {item.id}
                    </td>
                    <td className="px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface-variant">
                      {currentInfo ? <div>기존: {currentInfo}</div> : null}
                      {item.reason ? <div className="text-warning">{item.reason}</div> : null}
                      {!currentInfo && !item.reason ? "—" : null}
                    </td>
                    <td className="px-gutter-md py-gutter-sm text-right whitespace-nowrap">
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <DialogFooter>
        <Button variant="text" size="compact" pill closesDialog>
          닫기
        </Button>
        <Button
          variant="primary"
          size="md"
          pill
          disabled={!canSync}
          onClick={() => void handleSync()}
          className="gap-gutter-sm"
        >
          <Icon name="sync" className="text-[18px]" />
          {isSyncing ? "반영 중..." : "동기화 반영"}
        </Button>
      </DialogFooter>
    </DialogFrame>
  );
}

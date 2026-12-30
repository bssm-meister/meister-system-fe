"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ProgressBar } from "@/components/ui/progress-bar";
import {
  isDesignatedHourlyItem,
  mapCriteriaAreas,
  summarizeRuleConfig,
  toScoringTypeLabel,
  type CriteriaAreaModel,
} from "@/app/admin/criteria/areas";
import {
  isValidMaxScoreInput,
  normalizeAiDraftRuleConfig,
} from "@/components/dialogs/ai-criteria-pdf-helpers";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { SubmittedDialog } from "@/components/dialogs/submitted-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FilePicker } from "@/components/ui/file-picker";
import { Icon } from "@/components/ui/icon";
import { ApiError, aiApi, criteriaApi, useAcademicYear, useAuth } from "@/lib/api";
import type { PdfCriteriaJobStatus } from "@/lib/api/endpoints/ai";
import type {
  GeneratedCriteriaDraft,
  GeneratedCriteriaItemApply,
  GeneratedCriteriaItemDraft,
  GeneratedCriteriaScoringType,
} from "@/lib/api/endpoints/ai";
import { cn } from "@/lib/cn";

const MAX_PDF_BYTES = 10 * 1024 * 1024;

export type AiCriteriaPdfData = {
  year?: number;
  defaultGrade?: number;
  areas?: Array<Pick<CriteriaAreaModel, "area_id" | "name" | "max_score">>;
  onSaved?: () => void | Promise<void>;
};

type EditableDraftItem = {
  key: string;
  selected: boolean;
  areaId: number | null;
  areaName: string;
  name: string;
  targetGrade: number;
  maxScore: string;
  scoringType: GeneratedCriteriaScoringType;
  requiresEvidence: boolean;
  ruleConfig: Record<string, unknown>;
  groupName: string | null;
  groupMaxScore: number | null;
};

export { isValidMaxScoreInput, normalizeAiDraftRuleConfig };

function toEditableItems(items: GeneratedCriteriaItemDraft[]): EditableDraftItem[] {
  return items.map((item, idx) => {
    const scoringType: GeneratedCriteriaScoringType =
      item.scoring_type === 4 && !isDesignatedHourlyItem(item.area_name, item.name)
        ? 1
        : item.scoring_type;
    const parsedMax = Number(item.max_score);
    const safeMax = Number.isFinite(parsedMax) && parsedMax >= 0 ? parsedMax : 0;
    return {
      key: `${idx}-${item.target_grade}-${item.name}`,
      selected: true,
      areaId: item.matched_area_id,
      areaName: item.area_name,
      name: item.name,
      targetGrade: item.target_grade,
      maxScore: String(item.max_score),
      scoringType,
      requiresEvidence: item.requires_evidence,
      ruleConfig: normalizeAiDraftRuleConfig(scoringType, safeMax, item.rule_config),
      groupName: item.group_name?.trim() || null,
      groupMaxScore: item.group_max_score ?? null,
    };
  });
}

const ACTIVE_JOB_STORAGE_PREFIX = "ai_pdf_active_job:";

function readStoredPdfJob(key: string): { jobId: string; grade: number } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { jobId?: unknown; grade?: unknown };
    if (typeof parsed.jobId === "string" && parsed.jobId) {
      return {
        jobId: parsed.jobId,
        grade: typeof parsed.grade === "number" ? parsed.grade : 0,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredPdfJob(key: string, value: { jobId: string; grade: number } | null) {
  if (typeof window === "undefined") return;
  try {
    if (value) {
      window.sessionStorage.setItem(key, JSON.stringify(value));
    } else {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // 무시
  }
}

type PdfUploadRow = {
  id: string;
  file: File | null;
  grade: number;
};

function gradeLabel(grade: number): string {
  return grade > 0 ? `${grade}학년` : "전체 학년";
}

export default function AiCriteriaPdfDialog() {
  const data = useDialogData<AiCriteriaPdfData>({});
  const { user } = useAuth();
  const { year: contextYear } = useAcademicYear();

  const isAdmin = user?.role === "admin";
  const targetYear = data.year ?? contextYear;
  const jobStorageKey = `${ACTIVE_JOB_STORAGE_PREFIX}${user?.uuid ?? user?.id ?? "anon"}:${targetYear}`;

  const nextRowSeqRef = useRef(2);
  const [rows, setRows] = useState<PdfUploadRow[]>(() => [
    { id: "row-1", file: null, grade: data.defaultGrade ?? 0 },
  ]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState<Pick<PdfCriteriaJobStatus, "stage" | "progress" | "message"> | null>(null);
  const [isApplying, setIsApplying] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const activeWsSetRef = useRef<Set<WebSocket>>(new Set());
  const activeJobIdsRef = useRef<string[]>([]);
  const unmountedRef = useRef(false);

  useEffect(() => {
    unmountedRef.current = false;
    const wsSet = activeWsSetRef.current;
    return () => {
      unmountedRef.current = true;
      for (const ws of wsSet) ws.close();
      wsSet.clear();
    };
  }, []);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<GeneratedCriteriaDraft | null>(null);
  const [showAllWarnings, setShowAllWarnings] = useState(false);
  const [items, setItems] = useState<EditableDraftItem[]>([]);
  const [fetchedAreas, setFetchedAreas] = useState<
    Array<Pick<CriteriaAreaModel, "area_id" | "name" | "max_score">>
  >([]);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  const areaOptions = useMemo(() => {
    if (fetchedAreas.length > 0) return fetchedAreas;
    return data.areas ?? [];
  }, [data.areas, fetchedAreas]);

  useEffect(() => {
    const stored = readStoredPdfJob(jobStorageKey);
    if (!stored) return;
    let cancelled = false;

    async function resumeJob(jobId: string, storedGrade: number) {
      activeJobIdsRef.current = [jobId];
      setIsGenerating(true);
      setRows((prev) =>
        prev.length > 0 ? [{ ...prev[0], grade: storedGrade }, ...prev.slice(1)] : prev,
      );
      setProgress({ stage: "QUEUED", progress: 10, message: "진행 중인 PDF 분석 상태를 불러오고 있습니다..." });
      try {
        const { ws_ticket } = await aiApi.issueCriteriaPdfWsTicket(jobId);
        const generated = await new Promise<GeneratedCriteriaDraft>((resolve, reject) => {
          if (typeof WebSocket === "undefined") {
            reject(new Error("NO_WS"));
            return;
          }
          let settled = false;
          const ws = new WebSocket(aiApi.criteriaPdfWsUrl(jobId, ws_ticket));
          activeWsSetRef.current.add(ws);

          ws.onmessage = (msgEvent) => {
            if (cancelled) return;
            try {
              const payload = JSON.parse(String(msgEvent.data)) as PdfCriteriaJobStatus;
              setProgress({
                stage: payload.stage,
                progress: payload.progress,
                message: payload.message,
              });
              if (payload.stage === "COMPLETED" && payload.result) {
                settled = true;
                ws.close();
                resolve(payload.result);
              } else if (payload.stage === "FAILED") {
                settled = true;
                ws.close();
                reject(new Error(payload.error || payload.message || "AI 세부 기준 생성 호출에 실패했습니다."));
              }
            } catch {
              // 무시
            }
          };

          ws.onerror = () => {
            if (settled || cancelled) return;
            settled = true;
            ws.close();
            reject(new Error("WS_ERR"));
          };

          ws.onclose = () => {
            activeWsSetRef.current.delete(ws);
            if (!settled) {
              settled = true;
              reject(new Error(cancelled ? "__UNMOUNTED__" : "WS_CLOSED"));
            }
          };
        }).catch(async (wsErr) => {
          if (wsErr instanceof Error && wsErr.message === "__UNMOUNTED__") throw wsErr;
          if (wsErr instanceof Error && wsErr.message !== "NO_WS" && wsErr.message !== "WS_ERR" && wsErr.message !== "WS_CLOSED") {
            throw wsErr;
          }
          for (let i = 0; i < 300; i += 1) {
            if (cancelled) throw new Error("__UNMOUNTED__");
            const status = await aiApi.getCriteriaPdfJob(jobId);
            if (cancelled) throw new Error("__UNMOUNTED__");
            setProgress({ stage: status.stage, progress: status.progress, message: status.message });
            if (status.stage === "COMPLETED" && status.result) return status.result;
            if (status.stage === "CANCELLED") throw new Error("__CANCELLED__");
            if (status.stage === "FAILED") {
              throw new Error(status.error || status.message || "AI 세부 기준 생성 호출에 실패했습니다.");
            }
            await new Promise((resolve) => window.setTimeout(resolve, 1000));
          }
          throw new Error("AI 분석 시간이 초과되었습니다. 다시 시도해 주세요.");
        });

        if (cancelled) return;
        writeStoredPdfJob(jobStorageKey, null);
        setDraft(generated);
        setItems(toEditableItems(generated.items ?? []));
      } catch (err) {
        if (
          cancelled ||
          (err instanceof Error && (err.message === "__UNMOUNTED__" || err.message === "__CANCELLED__"))
        ) {
          writeStoredPdfJob(jobStorageKey, null);
          return;
        }
        writeStoredPdfJob(jobStorageKey, null);
        if (err instanceof ApiError && err.status !== 404) {
          setError(err.message);
        } else if (err instanceof Error && !(err instanceof ApiError)) {
          setError(err.message);
        }
      } finally {
        activeJobIdsRef.current = [];
        if (!cancelled) {
          setIsGenerating(false);
          setProgress(null);
        }
      }
    }

    void resumeJob(stored.jobId, stored.grade);
    return () => {
      cancelled = true;
    };
  }, [jobStorageKey]);

  const singleGradeFilter = rows.length === 1 && rows[0].grade > 0 ? rows[0].grade : undefined;

  useEffect(() => {
    if (!isAdmin || !targetYear) return;
    let cancelled = false;
    criteriaApi
      .getTree({ year: targetYear, ...(singleGradeFilter ? { grade: singleGradeFilter } : {}) })
      .then((tree) => {
        if (cancelled) return;
        const mapped = mapCriteriaAreas(tree.areas as Array<Record<string, unknown>>);
        setFetchedAreas(
          mapped.map((area) => ({
            area_id: area.area_id,
            name: area.name,
            max_score: area.max_score,
          })),
        );
      })
      .catch(() => {
        // 영역 목록 보조 조회 실패 시 기존 전달된 area 또는 AI 매칭 ID만 유지
      });
    return () => {
      cancelled = true;
    };
  }, [isAdmin, targetYear, singleGradeFilter]);

  function handleRowFileChange(rowId: string, nextFile: File | null) {
    setError(null);
    if (!nextFile) {
      setRows((prev) => prev.map((row) => (row.id === rowId ? { ...row, file: null } : row)));
      return;
    }
    if (!nextFile.name.toLowerCase().endsWith(".pdf")) {
      setError("PDF 파일(.pdf)만 업로드할 수 있습니다.");
      return;
    }
    if (nextFile.size > MAX_PDF_BYTES) {
      setError("PDF 파일 크기는 최대 10MB까지 지원합니다.");
      return;
    }
    setRows((prev) => prev.map((row) => (row.id === rowId ? { ...row, file: nextFile } : row)));
  }

  function handleRowGradeChange(rowId: string, nextGrade: number) {
    setRows((prev) => prev.map((row) => (row.id === rowId ? { ...row, grade: nextGrade } : row)));
  }

  function handleAddRow() {
    setError(null);
    setRows((prev) => {
      if (prev.length >= 4) return prev;
      const usedGrades = new Set(prev.map((row) => row.grade));
      const nextGrade = [1, 2, 3, 0].find((g) => !usedGrades.has(g)) ?? 0;
      const id = `row-${nextRowSeqRef.current++}`;
      return [...prev, { id, file: null, grade: nextGrade }];
    });
  }

  function handleRemoveRow(rowId: string) {
    setError(null);
    setRows((prev) => (prev.length > 1 ? prev.filter((row) => row.id !== rowId) : prev));
  }

  async function handleGenerate(event: React.FormEvent) {
    event.preventDefault();
    if (isGenerating || isApplying) return;
    const targetRows = rows.filter((row): row is PdfUploadRow & { file: File } => row.file !== null);
    if (targetRows.length === 0) {
      setError("운영계획 PDF 파일을 먼저 선택해 주세요.");
      return;
    }
    if (targetRows.length !== rows.length) {
      setError("추가한 행의 PDF 파일을 모두 선택하거나 빈 행을 삭제해 주세요.");
      return;
    }

    setIsGenerating(true);
    setProgress({ stage: "QUEUED", progress: 5, message: "PDF 파일을 서버로 전송하고 있습니다..." });
    setError(null);
    setDraft(null);
    setItems([]);

    const rowProgressMap = new Map<string, number>();
    const updateAggregateProgress = (
      rowId: string,
      stage: PdfCriteriaJobStatus["stage"],
      pct: number,
      rowMessage: string,
    ) => {
      rowProgressMap.set(rowId, pct);
      if (targetRows.length === 1) {
        setProgress({ stage, progress: pct, message: rowMessage });
        return;
      }
      const totalPct = targetRows.reduce((sum, r) => sum + (rowProgressMap.get(r.id) ?? 5), 0);
      const avgPct = Math.round(totalPct / targetRows.length);
      const doneCount = targetRows.filter((r) => (rowProgressMap.get(r.id) ?? 0) >= 100).length;
      setProgress({
        stage,
        progress: avgPct,
        message: `${targetRows.map((r) => gradeLabel(r.grade)).join("·")} PDF 분석 중 (${doneCount}/${targetRows.length} 완료)`,
      });
    };

    const pollJob = async (
      jobId: string,
      rowId: string,
    ): Promise<GeneratedCriteriaDraft> => {
      for (let i = 0; i < 300; i += 1) {
        if (unmountedRef.current) {
          throw new Error("__UNMOUNTED__");
        }
        const status = await aiApi.getCriteriaPdfJob(jobId);
        if (unmountedRef.current) {
          throw new Error("__UNMOUNTED__");
        }
        updateAggregateProgress(rowId, status.stage, status.progress, status.message);
        if (status.stage === "COMPLETED" && status.result) {
          updateAggregateProgress(rowId, "COMPLETED", 100, status.message);
          return status.result;
        }
        if (status.stage === "CANCELLED") {
          throw new Error("__CANCELLED__");
        }
        if (status.stage === "FAILED") {
          throw new Error(status.error || status.message || "AI 세부 기준 생성 호출에 실패했습니다.");
        }
        await new Promise((resolve) => window.setTimeout(resolve, 1000));
      }
      throw new Error("AI 분석 시간이 초과되었습니다. 다시 시도해 주세요.");
    };

    const waitViaWs = async (
      jobId: string,
      initialTicket: string,
      rowId: string,
    ): Promise<GeneratedCriteriaDraft> => {
      if (typeof WebSocket === "undefined") {
        return pollJob(jobId, rowId);
      }
      let ticket = initialTicket;
      for (let attempt = 0; attempt < 10; attempt += 1) {
        if (unmountedRef.current) throw new Error("__UNMOUNTED__");
        try {
          return await new Promise<GeneratedCriteriaDraft>((resolve, reject) => {
            let settled = false;
            const ws = new WebSocket(aiApi.criteriaPdfWsUrl(jobId, ticket));
            activeWsSetRef.current.add(ws);

            ws.onmessage = (msgEvent) => {
              if (unmountedRef.current) return;
              try {
                const payload = JSON.parse(String(msgEvent.data)) as PdfCriteriaJobStatus;
                updateAggregateProgress(rowId, payload.stage, payload.progress, payload.message);
                if (payload.stage === "COMPLETED" && payload.result) {
                  settled = true;
                  updateAggregateProgress(rowId, "COMPLETED", 100, payload.message);
                  ws.close();
                  resolve(payload.result);
                } else if (payload.stage === "CANCELLED") {
                  settled = true;
                  ws.close();
                  reject(new Error("__CANCELLED__"));
                } else if (payload.stage === "FAILED") {
                  settled = true;
                  ws.close();
                  reject(new Error(payload.error || payload.message || "AI 세부 기준 생성 호출에 실패했습니다."));
                }
              } catch {
                // 무시
              }
            };

            ws.onerror = () => {
              if (settled || unmountedRef.current) return;
              settled = true;
              ws.close();
              reject(new Error("__WS_RETRY__"));
            };

            ws.onclose = () => {
              activeWsSetRef.current.delete(ws);
              if (!settled) {
                settled = true;
                reject(new Error(unmountedRef.current ? "__UNMOUNTED__" : "__WS_RETRY__"));
              }
            };
          });
        } catch (err) {
          if (err instanceof Error && err.message === "__WS_RETRY__") {
            await new Promise((resolve) => window.setTimeout(resolve, 1000));
            const reissued = await aiApi.issueCriteriaPdfWsTicket(jobId);
            ticket = reissued.ws_ticket;
            continue;
          }
          throw err;
        }
      }
      return pollJob(jobId, rowId);
    };

    try {
      const results = await Promise.all(
        targetRows.map(async (row) => {
          const formData = new FormData();
          formData.append("file", row.file);
          if (targetYear > 0) {
            formData.append("year", String(targetYear));
          }
          if (row.grade > 0) {
            formData.append("grade", String(row.grade));
          }
          const { job_id, ws_ticket } = await aiApi.startCriteriaPdfJob(formData);
          activeJobIdsRef.current.push(job_id);
          if (targetRows.length === 1) {
            writeStoredPdfJob(jobStorageKey, { jobId: job_id, grade: row.grade });
          }
          const generated = await waitViaWs(job_id, ws_ticket, row.id);
          return { row, generated };
        }),
      );

      writeStoredPdfJob(jobStorageKey, null);
      const mergedDraft: GeneratedCriteriaDraft =
        results.length === 1
          ? results[0].generated
          : {
              ...results[0].generated,
              extracted_pages: results.reduce(
                (sum, r) => sum + (r.generated.extracted_pages ?? 0),
                0,
              ),
              warnings: Array.from(
                new Set(results.flatMap((r) => r.generated.warnings ?? [])),
              ),
              items: results.flatMap((r) => r.generated.items ?? []),
            };
      setDraft(mergedDraft);
      setItems(toEditableItems(mergedDraft.items ?? []));
    } catch (err) {
      if (err instanceof Error && err.message === "__UNMOUNTED__") {
        return;
      }
      writeStoredPdfJob(jobStorageKey, null);
      if (err instanceof Error && err.message === "__CANCELLED__") {
        setError("AI 분석을 중단했습니다.");
        return;
      }
      setError(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : "운영계획 PDF에서 세부 기준 초안을 생성하지 못했습니다.",
      );
    } finally {
      activeJobIdsRef.current = [];
      if (!unmountedRef.current) {
        setIsGenerating(false);
        setProgress(null);
      }
    }
  }

  async function handleCancelGeneration() {
    const jobIds = [...activeJobIdsRef.current];
    if (!isGenerating || isCancelling) return;
    setIsCancelling(true);
    writeStoredPdfJob(jobStorageKey, null);
    for (const ws of activeWsSetRef.current) ws.close();
    activeWsSetRef.current.clear();
    try {
      await Promise.allSettled(jobIds.map((id) => aiApi.cancelCriteriaPdfJob(id)));
    } catch {
      // 이미 완료/만료된 작업이어도 UI 상태를 정리한다.
    } finally {
      activeJobIdsRef.current = [];
      setIsCancelling(false);
      setIsGenerating(false);
      setProgress(null);
      setError("AI 분석을 중단했습니다.");
    }
  }

  function patchItem(key: string, patch: Partial<EditableDraftItem>) {
    setItems((prev) =>
      prev.map((entry) => {
        if (entry.key !== key) return entry;
        const next = { ...entry, ...patch };
        if (next.scoringType === 4 && !isDesignatedHourlyItem(next.areaName, next.name)) {
          next.scoringType = 1;
        }
        const scoringTypeChanged =
          patch.scoringType !== undefined || next.scoringType !== entry.scoringType;
        const maxScoreChanged = patch.maxScore !== undefined;
        if (scoringTypeChanged || maxScoreChanged) {
          const parsedMax = Number(next.maxScore);
          if (
            scoringTypeChanged ||
            (next.maxScore.trim() !== "" && Number.isFinite(parsedMax) && parsedMax >= 0)
          ) {
            const safeMax = Number.isFinite(parsedMax) && parsedMax >= 0 ? parsedMax : 0;
            next.ruleConfig = normalizeAiDraftRuleConfig(
              next.scoringType,
              safeMax,
              next.ruleConfig,
            );
          }
        }
        return next;
      }),
    );
  }

  function toggleAll(checked: boolean) {
    setItems((prev) => prev.map((entry) => ({ ...entry, selected: checked })));
  }

  const selectedItems = items.filter((entry) => entry.selected);
  const allSelected = items.length > 0 && selectedItems.length === items.length;
  const unresolvedCount = selectedItems.filter((entry) => !entry.areaId).length;

  async function handleApply() {
    if (!isAdmin || !draft || isApplying || isGenerating) return;
    if (selectedItems.length === 0) {
      setError("반영할 세부 항목을 1개 이상 선택해 주세요.");
      return;
    }

    const payloadItems: GeneratedCriteriaItemApply[] = [];
    for (const entry of selectedItems) {
      const trimmedName = entry.name.trim();
      if (!entry.areaId) {
        setError(`「${trimmedName || entry.areaName}」 항목에 연결할 인증 영역을 선택해 주세요.`);
        return;
      }
      if (!trimmedName) {
        setError("선택된 항목 중 항목명이 비어 있는 행이 있습니다.");
        return;
      }
      const trimmedMax = entry.maxScore.trim();
      const parsedMax = Number(trimmedMax);
      if (!trimmedMax || !Number.isFinite(parsedMax) || parsedMax < 0 || parsedMax > 999.99) {
        setError(`「${trimmedName}」의 상한 점수는 0 ~ 999.99 사이여야 합니다.`);
        return;
      }
      if (!isValidMaxScoreInput(trimmedMax)) {
        setError(`「${trimmedName}」의 상한 점수는 소수점 둘째 자리까지만 입력할 수 있습니다.`);
        return;
      }
      const effectiveScoringType: GeneratedCriteriaScoringType =
        entry.scoringType === 4 && !isDesignatedHourlyItem(entry.areaName, trimmedName)
          ? 1
          : entry.scoringType;
      payloadItems.push({
        area_id: entry.areaId,
        name: trimmedName,
        target_grade: entry.targetGrade,
        max_score: parsedMax,
        scoring_type: effectiveScoringType,
        requires_evidence: entry.requiresEvidence,
        rule_config: normalizeAiDraftRuleConfig(
          effectiveScoringType,
          parsedMax,
          entry.ruleConfig,
        ),
        ...(entry.groupName
          ? {
              group_name: entry.groupName,
              ...(entry.groupMaxScore !== null ? { group_max_score: entry.groupMaxScore } : {}),
            }
          : {}),
      });
    }

    setIsApplying(true);
    setError(null);
    try {
      const result = await aiApi.applyGeneratedCriteria({
        year: draft.year,
        items: payloadItems,
      });
      await data.onSaved?.();
      setDoneMessage(`${draft.year}학년도 인증 기준에 세부 항목 ${result.applied_count}건을 반영했습니다.`);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "생성된 세부 항목을 인증 기준에 반영하지 못했습니다.",
      );
    } finally {
      setIsApplying(false);
    }
  }

  if (doneMessage) {
    return <SubmittedDialog title="AI 세부 기준을 반영했습니다" description={doneMessage} />;
  }

  return (
    <DialogFrame
      labelledBy="ai-pdf-title"
      describedBy="ai-pdf-desc"
      busy={isApplying}
      confirmDiscard={!isGenerating}
      className="max-w-[1160px]"
    >
      <DialogHeader
        titleId="ai-pdf-title"
        title="운영계획 PDF 기반 AI 세부 기준 생성"
        descriptionId="ai-pdf-desc"
        description="마이스터역량인증제 운영계획 PDF를 분석해 세부 평가 항목 초안을 자동으로 만듭니다."
      />

      <form
        aria-busy={isGenerating || isApplying}
        onSubmit={(event) => void handleGenerate(event)}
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

        <fieldset disabled={isGenerating || isApplying} className="contents">
          <div className="flex flex-col gap-gutter-sm">
            {rows.map((row, index) => (
              <div
                key={row.id}
                className="grid grid-cols-1 md:grid-cols-[1fr_11rem_auto] gap-gutter-sm items-end"
              >
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor={`ai-pdf-file-${row.id}`}
                    className="font-label text-label-md text-on-surface"
                  >
                    운영계획 PDF 파일{rows.length > 1 ? ` (${index + 1})` : ""}
                  </label>
                  <FilePicker
                    id={`ai-pdf-file-${row.id}`}
                    accept=".pdf,application/pdf"
                    file={row.file}
                    onChange={(nextFile) => handleRowFileChange(row.id, nextFile)}
                    disabled={isGenerating || isApplying}
                    placeholder="운영계획 PDF를 선택하세요"
                    hint="PDF (.pdf) · 최대 10MB"
                  />
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor={`ai-pdf-grade-${row.id}`}
                    className="font-label text-label-md text-on-surface"
                  >
                    대상 학년
                  </label>
                  <select
                    id={`ai-pdf-grade-${row.id}`}
                    value={row.grade}
                    onChange={(event) => handleRowGradeChange(row.id, Number(event.target.value))}
                    className="w-full min-h-12 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                  >
                    <option value={0}>전체 학년</option>
                    <option value={1}>1학년</option>
                    <option value={2}>2학년</option>
                    <option value={3}>3학년</option>
                  </select>
                </div>

                {rows.length > 1 ? (
                  <Button
                    type="button"
                    variant="dangerText"
                    size="compact"
                    aria-label={`행 ${index + 1} 삭제`}
                    onClick={() => handleRemoveRow(row.id)}
                    className="min-h-12 px-gutter-sm"
                  >
                    <Icon name="delete" className="text-[18px]" />
                  </Button>
                ) : (
                  <div className="hidden md:block" />
                )}
              </div>
            ))}

            <div className="flex justify-start">
              <Button
                type="button"
                variant="secondary"
                size="compact"
                disabled={isGenerating || isApplying || rows.length >= 4}
                onClick={handleAddRow}
                className="gap-1"
              >
                <Icon name="add" className="text-[18px]" />
                학년별 PDF 행 추가
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
              {targetYear > 0 ? `기준 학년도: ${targetYear}학년도` : "활성 학년도 기준"} · 배점유형은
              고정 배점과 구간·등급표 환산 중심으로 생성됩니다.
            </span>
            <div className="flex items-center gap-gutter-xs shrink-0">
              {isGenerating ? (
                <Button
                  type="button"
                  variant="dangerText"
                  size="compact"
                  disabled={isCancelling}
                  onClick={() => void handleCancelGeneration()}
                  className="gap-1"
                >
                  <Icon name="stop_circle" className="text-[18px]" />
                  {isCancelling ? "중단 중..." : "분석 중단"}
                </Button>
              ) : null}
              <Button
                type="submit"
                variant={draft ? "secondary" : "primary"}
                size="compact"
                disabled={rows.some((row) => !row.file) || isGenerating || isApplying}
                className="gap-gutter-xs shrink-0"
              >
                <Icon name="auto_awesome" className="text-[18px]" />
                {isGenerating ? "PDF 분석 중..." : draft ? "초안 다시 생성" : "AI 세부 내용 생성"}
              </Button>
            </div>
          </div>
          {isGenerating && progress ? (
            <div
              role="status"
              aria-live="polite"
              className="rounded-md bg-surface-container-low px-gutter-md py-gutter-sm flex flex-col gap-gutter-xs"
            >
              <div className="flex items-center justify-between gap-gutter-sm font-label text-label-md text-on-surface">
                <span>{progress.message}</span>
                <span className="tabular-nums text-primary">{progress.progress}%</span>
              </div>
              <ProgressBar value={progress.progress} size="md" />
              <p className="font-body text-body-sm text-on-surface-variant">
                창을 닫고 다른 화면으로 이동해도 분석은 계속 진행되며, 완료 시 알림으로 안내됩니다.
              </p>
            </div>
          ) : null}
        </fieldset>
      </form>

      {draft ? (
        <section aria-label="AI 생성 세부 기준 초안" className="flex flex-col gap-gutter-sm">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm rounded-md bg-surface-container-low px-gutter-md py-gutter-sm">
            <div className="flex flex-wrap items-center gap-gutter-xs">
              <Badge tone="info">모델 {draft.model}</Badge>
              <Badge tone="neutral" className="tabular-nums">
                추출 {draft.extracted_pages}페이지
              </Badge>
              <Badge tone="success" className="tabular-nums">
                초안 {items.length}건 · 선택 {selectedItems.length}건
              </Badge>
            </div>
            {items.length > 0 && isAdmin ? (
              <label className="inline-flex items-center gap-gutter-xs font-label text-label-md text-on-surface cursor-pointer">
                <input
                  type="checkbox"
                  checked={allSelected}
                  disabled={isApplying}
                  onChange={(event) => toggleAll(event.target.checked)}
                  className="rounded-xs border-outline-variant text-primary focus:ring-primary"
                />
                전체 선택
              </label>
            ) : null}
          </div>

          {draft.warnings.length > 0 ? (
            <div
              role="note"
              className="rounded-md bg-warning-container/80 text-on-warning-container px-gutter-md py-gutter-sm flex flex-col gap-1.5 font-body text-body-sm"
            >
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-md">
                  확인 필요 요약 ({draft.warnings.length}건)
                </span>
                {draft.warnings.length > 3 ? (
                  <button
                    type="button"
                    onClick={() => setShowAllWarnings((prev) => !prev)}
                    className="font-label text-label-sm underline underline-offset-2 hover:opacity-80"
                  >
                    {showAllWarnings ? "요약 보기" : `전체 보기 (${draft.warnings.length}건)`}
                  </button>
                ) : null}
              </div>
              <ul className="list-disc pl-4 flex flex-col gap-1">
                {(showAllWarnings ? draft.warnings : draft.warnings.slice(0, 3)).map(
                  (warning, idx) => (
                    <li key={idx}>{warning}</li>
                  ),
                )}
              </ul>
            </div>
          ) : null}

          {!isAdmin ? (
            <p
              role="note"
              className="rounded-md bg-surface-container-low px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface-variant"
            >
              초안 생성 및 검토는 교사도 가능하지만, 인증 기준 반영은 관리자 계정에서만 실행할 수
              있습니다.
            </p>
          ) : unresolvedCount > 0 ? (
            <p
              role="note"
              className="rounded-md bg-warning-container/70 text-on-warning-container px-gutter-md py-gutter-sm font-body text-body-sm"
            >
              영역이 자동으로 연결되지 않은 선택 항목이 {unresolvedCount}건 있습니다. 영역을
              선택하거나 해당 학년도에 영역을 먼저 생성해 주세요.
            </p>
          ) : null}

          {items.length === 0 ? (
            <p className="rounded-md border border-outline-variant/40 px-gutter-md py-gutter-md font-body text-body-sm text-on-surface-variant">
              PDF에서 추출된 세부 평가 항목이 없습니다.
            </p>
          ) : (
            <div className="max-h-96 overflow-auto rounded-md border border-outline-variant/50 bg-surface-container-lowest">
              <table className="w-full min-w-[980px] border-collapse text-left">
                <thead className="bg-surface-container-low/70 border-b border-outline-variant/40 sticky top-0 z-10">
                  <tr>
                    {isAdmin ? (
                      <th scope="col" className="px-gutter-sm py-gutter-xs w-10 text-center">
                        <span className="sr-only">선택</span>
                      </th>
                    ) : null}
                    <th scope="col" className={headClass}>
                      영역
                    </th>
                    <th scope="col" className={headClass}>
                      항목명
                    </th>
                    <th scope="col" className={headClass}>
                      학년
                    </th>
                    <th scope="col" className={headClass}>
                      배점 유형
                    </th>
                    <th scope="col" className={cn(headClass, "text-right")}>
                      상한
                    </th>
                    <th scope="col" className={headClass}>
                      규칙 요약
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/30 font-body text-body-sm text-on-surface">
                  {items.map((entry) => {
                    const allowHourly = isDesignatedHourlyItem(entry.areaName, entry.name);
                    return (
                      <tr
                        key={entry.key}
                        className={cn(!entry.selected && isAdmin && "opacity-55")}
                      >
                        {isAdmin ? (
                          <td className="px-gutter-sm py-gutter-xs text-center">
                            <input
                              type="checkbox"
                              aria-label={`${entry.name} 선택`}
                              checked={entry.selected}
                              disabled={isApplying}
                              onChange={(event) =>
                                patchItem(entry.key, { selected: event.target.checked })
                              }
                              className="rounded-xs border-outline-variant text-primary focus:ring-primary"
                            />
                          </td>
                        ) : null}
                        <td className="px-gutter-sm py-gutter-xs min-w-[155px]">
                          {isAdmin && areaOptions.length > 0 ? (
                            <select
                              aria-label={`${entry.name} 영역`}
                              value={entry.areaId ?? ""}
                              disabled={isApplying}
                              onChange={(event) => {
                                const nextId = event.target.value
                                  ? Number(event.target.value)
                                  : null;
                                const matched = areaOptions.find((a) => a.area_id === nextId);
                                patchItem(entry.key, {
                                  areaId: nextId,
                                  areaName: matched?.name ?? entry.areaName,
                                });
                              }}
                              className={cn(
                                inputCellClass,
                                !entry.areaId && "border-warning text-error",
                              )}
                            >
                              <option value="">영역 선택 ({entry.areaName})</option>
                              {areaOptions.map((area) => (
                                <option key={area.area_id} value={area.area_id}>
                                  {area.name}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="inline-flex items-center gap-1">
                              <span>{entry.areaName}</span>
                              {!entry.areaId ? (
                                <Badge tone="warning" size="sm">
                                  미연결
                                </Badge>
                              ) : null}
                            </span>
                          )}
                        </td>
                        <td className="px-gutter-sm py-gutter-xs min-w-[240px]">
                          {isAdmin ? (
                            <div className="flex flex-col gap-1">
                              <input
                                type="text"
                                aria-label={`${entry.areaName} 항목명`}
                                value={entry.name}
                                maxLength={100}
                                disabled={isApplying}
                                onChange={(event) =>
                                  patchItem(entry.key, { name: event.target.value })
                                }
                                className={inputCellClass}
                              />
                              {entry.groupName ? (
                                <span className="text-label-sm text-primary">
                                  공유 상한 그룹: {entry.groupName} (
                                  {entry.groupMaxScore ?? entry.maxScore}점)
                                </span>
                              ) : null}
                            </div>
                          ) : (
                            <div className="flex flex-col gap-0.5">
                              <span className="font-title text-title-sm">{entry.name}</span>
                              {entry.groupName ? (
                                <span className="text-label-sm text-primary">
                                  공유 상한 그룹: {entry.groupName} (
                                  {entry.groupMaxScore ?? entry.maxScore}점)
                                </span>
                              ) : null}
                            </div>
                          )}
                        </td>
                        <td className="px-gutter-sm py-gutter-xs min-w-[96px] whitespace-nowrap">
                          {isAdmin ? (
                            <select
                              aria-label={`${entry.name} 대상 학년`}
                              value={entry.targetGrade}
                              disabled={isApplying}
                              onChange={(event) =>
                                patchItem(entry.key, { targetGrade: Number(event.target.value) })
                              }
                              className={inputCellClass}
                            >
                              <option value={0}>전체</option>
                              <option value={1}>1학년</option>
                              <option value={2}>2학년</option>
                              <option value={3}>3학년</option>
                            </select>
                          ) : (
                            <span>{entry.targetGrade ? `${entry.targetGrade}학년` : "전체"}</span>
                          )}
                        </td>
                        <td className="px-gutter-sm py-gutter-xs min-w-[132px] whitespace-nowrap">
                          {isAdmin ? (
                            <select
                              aria-label={`${entry.name} 배점 유형`}
                              value={entry.scoringType}
                              disabled={isApplying}
                              onChange={(event) =>
                                patchItem(entry.key, {
                                  scoringType: Number(
                                    event.target.value,
                                  ) as GeneratedCriteriaScoringType,
                                })
                              }
                              className={inputCellClass}
                            >
                              <option value={1}>{toScoringTypeLabel(1)}</option>
                              <option value={3}>{toScoringTypeLabel(3)}</option>
                              {allowHourly ? (
                                <option value={4}>{toScoringTypeLabel(4)}</option>
                              ) : null}
                            </select>
                          ) : (
                            <span>{toScoringTypeLabel(entry.scoringType)}</span>
                          )}
                        </td>
                        <td className="px-gutter-sm py-gutter-xs w-24 text-right tabular-nums">
                          {isAdmin ? (
                            <input
                              type="number"
                              aria-label={`${entry.name} 상한 점수`}
                              min={0}
                              max={999.99}
                              step="0.01"
                              value={entry.maxScore}
                              disabled={isApplying}
                              onChange={(event) =>
                                patchItem(entry.key, { maxScore: event.target.value })
                              }
                              className={cn(inputCellClass, "text-right tabular-nums")}
                            />
                          ) : (
                            <span>{entry.maxScore}점</span>
                          )}
                        </td>
                        <td className="px-gutter-sm py-gutter-xs min-w-[160px] text-on-surface-variant tabular-nums">
                          {summarizeRuleConfig(
                            entry.scoringType,
                            entry.ruleConfig,
                            Number(entry.maxScore) || 0,
                          ) || "기본 규칙"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}

      <DialogFooter>
        <Button variant="text" size="compact" pill closesDialog>
          닫기
        </Button>
        {isAdmin && draft && items.length > 0 ? (
          <Button
            variant="primary"
            size="md"
            pill
            disabled={isApplying || isGenerating || selectedItems.length === 0}
            onClick={() => void handleApply()}
            className="gap-gutter-xs"
          >
            <Icon name="check_circle" className="text-[18px]" />
            {isApplying ? "반영 중..." : `선택 항목 기준에 반영 (${selectedItems.length}건)`}
          </Button>
        ) : null}
      </DialogFooter>
    </DialogFrame>
  );
}

const headClass =
  "px-gutter-sm py-gutter-xs font-label text-label-sm text-on-surface-variant whitespace-nowrap";
const inputCellClass =
  "w-full min-w-0 min-h-9 px-2 py-1 rounded-sm border border-outline-variant/50 bg-surface-container-lowest font-body text-body-sm text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20";

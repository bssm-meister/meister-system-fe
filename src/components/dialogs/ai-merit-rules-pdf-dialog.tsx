"use client";

import { useEffect, useRef, useState } from "react";
import { pdfFileError } from "@/components/dialogs/ai-criteria-pdf-helpers";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { SubmittedDialog } from "@/components/dialogs/submitted-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FilePicker } from "@/components/ui/file-picker";
import { Icon } from "@/components/ui/icon";
import { ProgressBar } from "@/components/ui/progress-bar";
import { ApiError, aiApi, useAcademicYear, useAuth } from "@/lib/api";
import type {
  GeneratedMeritRuleDraft,
  GeneratedMeritRulesDraft,
  MeritRulesPdfJobStatus,
} from "@/lib/api/endpoints/ai";
import { cn } from "@/lib/cn";

export type AiMeritRulesPdfData = {
  year?: number;
  onSaved?: () => void | Promise<void>;
};

type EditableRule = GeneratedMeritRuleDraft & { key: string; selected: boolean };

const ACTIVE_JOB_STORAGE_PREFIX = "ai_merit_pdf_active_job:";

function readStoredJob(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw && raw.trim() ? raw.trim() : null;
  } catch {
    return null;
  }
}

function writeStoredJob(key: string, jobId: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (jobId) {
      window.sessionStorage.setItem(key, jobId);
    } else {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // 무시
  }
}

export default function AiMeritRulesPdfDialog() {
  const data = useDialogData<AiMeritRulesPdfData>({});
  const { user } = useAuth();
  const { year: contextYear } = useAcademicYear();
  const targetYear = data.year ?? contextYear;
  const jobStorageKey = `${ACTIVE_JOB_STORAGE_PREFIX}${user?.uuid ?? user?.id ?? "anon"}:${targetYear}`;

  const [file, setFile] = useState<File | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [progress, setProgress] = useState<Pick<
    MeritRulesPdfJobStatus,
    "stage" | "progress" | "message"
  > | null>(null);
  const [isApplying, setIsApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<GeneratedMeritRulesDraft | null>(null);
  const [rules, setRules] = useState<EditableRule[]>([]);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  const activeWsRef = useRef<WebSocket | null>(null);
  const activeJobIdRef = useRef<string | null>(null);
  const unmountedRef = useRef(false);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      activeWsRef.current?.close();
    };
  }, []);

  const selected = rules.filter((r) => r.selected);

  function applyDraftResult(res: GeneratedMeritRulesDraft) {
    setDraft(res);
    setRules(
      (res.rules ?? []).map((r, i) => ({
        ...r,
        key: `${i}-${r.code}`,
        selected: true,
      })),
    );
  }

  async function pollJob(jobId: string, isCancelled: () => boolean): Promise<GeneratedMeritRulesDraft> {
    for (let i = 0; i < 300; i += 1) {
      if (isCancelled()) throw new Error("__UNMOUNTED__");
      const status = await aiApi.getMeritRulesPdfJob(jobId);
      if (isCancelled()) throw new Error("__UNMOUNTED__");
      setProgress({ stage: status.stage, progress: status.progress, message: status.message });
      if (status.stage === "COMPLETED" && status.result) return status.result;
      if (status.stage === "CANCELLED") throw new Error("__CANCELLED__");
      if (status.stage === "FAILED") {
        throw new Error(status.error || status.message || "AI 생활규정 생성 호출에 실패했습니다.");
      }
      await new Promise((resolve) => window.setTimeout(resolve, 1000));
    }
    throw new Error("AI 분석 시간이 초과되었습니다. 다시 시도해 주세요.");
  }

  async function waitViaWs(
    jobId: string,
    initialTicket: string,
    isCancelled: () => boolean,
  ): Promise<GeneratedMeritRulesDraft> {
    if (typeof WebSocket === "undefined") {
      return pollJob(jobId, isCancelled);
    }
    let ticket = initialTicket;
    for (let attempt = 0; attempt < 10; attempt += 1) {
      if (isCancelled()) throw new Error("__UNMOUNTED__");
      try {
        return await new Promise<GeneratedMeritRulesDraft>((resolve, reject) => {
          let settled = false;
          const ws = new WebSocket(aiApi.criteriaPdfWsUrl(jobId, ticket));
          activeWsRef.current = ws;

          ws.onmessage = (msgEvent) => {
            if (isCancelled()) return;
            try {
              const payload = JSON.parse(String(msgEvent.data)) as MeritRulesPdfJobStatus;
              setProgress({
                stage: payload.stage,
                progress: payload.progress,
                message: payload.message,
              });
              if (payload.stage === "COMPLETED" && payload.result) {
                settled = true;
                ws.close();
                resolve(payload.result);
              } else if (payload.stage === "CANCELLED") {
                settled = true;
                ws.close();
                reject(new Error("__CANCELLED__"));
              } else if (payload.stage === "FAILED") {
                settled = true;
                ws.close();
                reject(
                  new Error(payload.error || payload.message || "AI 생활규정 생성 호출에 실패했습니다."),
                );
              }
            } catch {
              // 무시
            }
          };

          ws.onerror = () => {
            if (settled || isCancelled()) return;
            settled = true;
            ws.close();
            reject(new Error("__WS_RETRY__"));
          };

          ws.onclose = () => {
            if (activeWsRef.current === ws) activeWsRef.current = null;
            if (!settled) {
              settled = true;
              reject(new Error(isCancelled() ? "__UNMOUNTED__" : "__WS_RETRY__"));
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
    return pollJob(jobId, isCancelled);
  }

  useEffect(() => {
    const storedJobId = readStoredJob(jobStorageKey);
    if (!storedJobId) return;
    let cancelled = false;

    async function resume(jobId: string) {
      activeJobIdRef.current = jobId;
      setIsGenerating(true);
      setProgress({
        stage: "QUEUED",
        progress: 10,
        message: "진행 중인 상벌점제 PDF 분석 상태를 불러오고 있습니다...",
      });
      try {
        const { ws_ticket } = await aiApi.issueCriteriaPdfWsTicket(jobId);
        const generated = await waitViaWs(jobId, ws_ticket, () => cancelled || unmountedRef.current);
        if (cancelled) return;
        writeStoredJob(jobStorageKey, null);
        applyDraftResult(generated);
      } catch (err) {
        if (
          cancelled ||
          (err instanceof Error && (err.message === "__UNMOUNTED__" || err.message === "__CANCELLED__"))
        ) {
          if (err instanceof Error && err.message === "__CANCELLED__") {
            writeStoredJob(jobStorageKey, null);
          }
          return;
        }
        writeStoredJob(jobStorageKey, null);
        if (err instanceof ApiError && err.status !== 404) {
          setError(err.message);
        } else if (err instanceof Error && !(err instanceof ApiError)) {
          setError(err.message);
        }
      } finally {
        activeJobIdRef.current = null;
        if (!cancelled) {
          setIsGenerating(false);
          setProgress(null);
        }
      }
    }

    void resume(storedJobId);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobStorageKey]);

  async function handleGenerate(event: React.FormEvent) {
    event.preventDefault();
    if (!file || isGenerating) return;
    const formData = new FormData();
    formData.append("file", file);
    if (targetYear > 0) formData.append("year", String(targetYear));

    setIsGenerating(true);
    setProgress({
      stage: "QUEUED",
      progress: 5,
      message: "상벌점제 PDF 파일을 서버로 전송하고 있습니다...",
    });
    setError(null);
    setDraft(null);
    setRules([]);
    try {
      const { job_id, ws_ticket } = await aiApi.startMeritRulesPdfJob(formData);
      activeJobIdRef.current = job_id;
      writeStoredJob(jobStorageKey, job_id);
      const res = await waitViaWs(job_id, ws_ticket, () => unmountedRef.current);
      writeStoredJob(jobStorageKey, null);
      applyDraftResult(res);
    } catch (err) {
      if (err instanceof Error && err.message === "__UNMOUNTED__") {
        return;
      }
      writeStoredJob(jobStorageKey, null);
      if (err instanceof Error && err.message === "__CANCELLED__") {
        setError("AI 분석을 중단했습니다.");
        return;
      }
      setError(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : "상벌점제 PDF 분석에 실패했습니다.",
      );
    } finally {
      activeJobIdRef.current = null;
      if (!unmountedRef.current) {
        setIsGenerating(false);
        setProgress(null);
      }
    }
  }

  async function handleCancelGeneration() {
    const jobId = activeJobIdRef.current;
    if (!isGenerating || isCancelling) return;
    setIsCancelling(true);
    writeStoredJob(jobStorageKey, null);
    activeWsRef.current?.close();
    activeWsRef.current = null;
    try {
      if (jobId) {
        await aiApi.cancelCriteriaPdfJob(jobId);
      }
    } catch {
      // 이미 완료/만료된 작업이어도 UI 상태를 정리한다.
    } finally {
      activeJobIdRef.current = null;
      setIsCancelling(false);
      setIsGenerating(false);
      setProgress(null);
      setError("AI 분석을 중단했습니다.");
    }
  }

  async function handleApply() {
    if (!draft || selected.length === 0 || isApplying) return;
    setIsApplying(true);
    setError(null);
    try {
      const res = await aiApi.applyGeneratedMeritRules({
        year: draft.year,
        rules: selected.map(({ code, type, name, points, description, related_area }) => ({
          code: code.trim(),
          type,
          name: name.trim(),
          points: Number(points),
          description: description ?? null,
          related_area: related_area ?? "인성/직업의식",
        })),
      });
      await data.onSaved?.();
      setDoneMessage(
        `${draft.year}학년도 생활규정에 ${res.applied_count}건을 반영했습니다.` +
          (res.skipped_count > 0 ? ` (중복 코드 ${res.skipped_count}건 건너뜀)` : ""),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "생활규정 반영에 실패했습니다.");
    } finally {
      setIsApplying(false);
    }
  }

  if (doneMessage) {
    return <SubmittedDialog title="AI 생활규정을 반영했습니다" description={doneMessage} />;
  }

  return (
    <DialogFrame
      labelledBy="ai-merit-pdf-title"
      describedBy="ai-merit-pdf-desc"
      busy={isApplying}
      confirmDiscard={!isGenerating}
      className="max-w-[960px]"
    >
      <DialogHeader
        titleId="ai-merit-pdf-title"
        title="상벌점제 PDF 기반 AI 생활규정 생성"
        descriptionId="ai-merit-pdf-desc"
        description="상벌점제 규정표 PDF를 분석해 상점·벌점 생활규정 초안을 자동으로 만듭니다."
      />

      <form onSubmit={(e) => void handleGenerate(e)} className="flex flex-col gap-gutter-md">
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
          >
            <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="flex flex-col sm:flex-row gap-gutter-sm items-end">
          <div className="flex-1 min-w-0 flex flex-col gap-gutter-xs">
            <label htmlFor="ai-merit-pdf-file" className="font-label text-label-md text-on-surface">
              상벌점제 규정 PDF 파일
            </label>
            <FilePicker
              id="ai-merit-pdf-file"
              accept=".pdf,application/pdf"
              file={file}
              onChange={(next) => {
                const problem = next ? pdfFileError(next) : null;
                setError(problem);
                setFile(problem ? null : next);
              }}
              disabled={isGenerating || isApplying}
              placeholder="상벌점제 규정 PDF를 선택하세요"
              hint="PDF (.pdf) · 최대 10MB"
            />
          </div>
          <div className="flex items-center gap-gutter-xs shrink-0">
            {isGenerating ? (
              <Button
                type="button"
                variant="dangerText"
                size="compact"
                disabled={isCancelling}
                onClick={() => void handleCancelGeneration()}
                className="min-h-12 gap-1"
              >
                <Icon name="stop_circle" className="text-[18px]" />
                {isCancelling ? "중단 중..." : "분석 중단"}
              </Button>
            ) : null}
            <Button
              type="submit"
              variant={draft ? "secondary" : "primary"}
              size="compact"
              disabled={!file || isGenerating || isApplying}
              className="min-h-12 gap-gutter-xs shrink-0"
            >
              <Icon name="auto_awesome" className="text-[18px]" />
              {isGenerating ? "분석 중..." : draft ? "다시 분석" : "AI 규정 생성"}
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
      </form>

      {draft ? (
        <section className="flex flex-col gap-gutter-sm">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm rounded-md bg-surface-container-low px-gutter-md py-gutter-sm">
            <div className="flex items-center gap-gutter-xs">
              <Badge tone="neutral">추출 {draft.extracted_pages}페이지</Badge>
              <Badge tone="success">
                초안 {rules.length}건 · 선택 {selected.length}건
              </Badge>
            </div>
            <label className="inline-flex items-center gap-gutter-xs font-label text-label-md cursor-pointer">
              <input
                type="checkbox"
                checked={rules.length > 0 && selected.length === rules.length}
                onChange={(e) => setRules((prev) => prev.map((r) => ({ ...r, selected: e.target.checked })))}
                className="rounded-xs border-outline-variant text-primary focus:ring-primary"
              />
              전체 선택
            </label>
          </div>

          {draft.warnings.length > 0 ? (
            <ul className="rounded-md bg-warning-container/80 text-on-warning-container px-gutter-md py-gutter-sm list-disc pl-8 font-body text-body-sm">
              {draft.warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          ) : null}

          <div className="max-h-80 overflow-auto rounded-md border border-outline-variant/50 bg-surface-container-lowest">
            <table className="w-full border-collapse text-left font-body text-body-sm">
              <thead className="bg-surface-container-low/70 border-b border-outline-variant/40 sticky top-0">
                <tr>
                  <th className="p-2 w-10 text-center">선택</th>
                  <th className="p-2 w-24">코드</th>
                  <th className="p-2 w-20">구분</th>
                  <th className="p-2">내용</th>
                  <th className="p-2 w-20 text-right">점수</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30">
                {rules.map((r) => (
                  <tr key={r.key} className={cn(!r.selected && "opacity-50")}>
                    <td className="p-2 text-center">
                      <input
                        type="checkbox"
                        checked={r.selected}
                        onChange={(e) =>
                          setRules((prev) =>
                            prev.map((row) =>
                              row.key === r.key ? { ...row, selected: e.target.checked } : row,
                            ),
                          )
                        }
                        className="rounded-xs border-outline-variant text-primary focus:ring-primary"
                      />
                    </td>
                    <td className="p-2 font-mono text-mono-sm">{r.code}</td>
                    <td className="p-2">
                      <Badge tone={r.type === "MERIT" ? "primary" : "error"} size="sm">
                        {r.type === "MERIT" ? "상점" : "벌점"}
                      </Badge>
                    </td>
                    <td className="p-2">
                      <div>{r.name}</div>
                      {r.description ? (
                        <div className="text-on-surface-variant text-label-sm">{r.description}</div>
                      ) : null}
                    </td>
                    <td
                      className={cn(
                        "p-2 text-right tabular-nums font-label",
                        r.type === "MERIT" ? "text-primary" : "text-error",
                      )}
                    >
                      {r.type === "MERIT" ? `+${Math.abs(r.points)}` : `-${Math.abs(r.points)}`}점
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <DialogFooter>
        <Button variant="text" size="compact" pill closesDialog>
          닫기
        </Button>
        {draft ? (
          <Button
            variant="primary"
            size="md"
            pill
            disabled={selected.length === 0 || isApplying}
            onClick={() => void handleApply()}
            className="gap-gutter-xs"
          >
            <Icon name="check_circle" className="text-[18px]" />
            {isApplying ? "반영 중..." : `선택 항목 반영 (${selected.length}건)`}
          </Button>
        ) : null}
      </DialogFooter>
    </DialogFrame>
  );
}

"use client";

import { useState } from "react";
import { pdfFileError } from "@/components/dialogs/ai-criteria-pdf-helpers";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { SubmittedDialog } from "@/components/dialogs/submitted-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FilePicker } from "@/components/ui/file-picker";
import { Icon } from "@/components/ui/icon";
import { ApiError, aiApi, useAcademicYear } from "@/lib/api";
import type { GeneratedMeritRuleDraft, GeneratedMeritRulesDraft } from "@/lib/api/endpoints/ai";
import { cn } from "@/lib/cn";

export type AiMeritRulesPdfData = {
  year?: number;
  onSaved?: () => void | Promise<void>;
};

type EditableRule = GeneratedMeritRuleDraft & { key: string; selected: boolean };

export default function AiMeritRulesPdfDialog() {
  const data = useDialogData<AiMeritRulesPdfData>({});
  const { year: contextYear } = useAcademicYear();
  const targetYear = data.year ?? contextYear;

  const [file, setFile] = useState<File | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<GeneratedMeritRulesDraft | null>(null);
  const [rules, setRules] = useState<EditableRule[]>([]);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  const selected = rules.filter((r) => r.selected);

  async function handleGenerate(event: React.FormEvent) {
    event.preventDefault();
    if (!file || isGenerating) return;
    const formData = new FormData();
    formData.append("file", file);
    if (targetYear > 0) formData.append("year", String(targetYear));

    setIsGenerating(true);
    setError(null);
    setDraft(null);
    setRules([]);
    try {
      const res = await aiApi.generateMeritRulesFromPdf(formData);
      setDraft(res);
      setRules(
        (res.rules ?? []).map((r, i) => ({
          ...r,
          key: `${i}-${r.code}`,
          selected: true,
        })),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "상벌점제 PDF 분석에 실패했습니다.");
    } finally {
      setIsGenerating(false);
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
      busy={isGenerating || isApplying}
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

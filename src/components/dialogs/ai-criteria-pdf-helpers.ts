import type {
  GeneratedCriteriaDraft,
  GeneratedCriteriaScoringType,
} from "../../lib/api/endpoints/ai.ts";

const MAX_PDF_MB = 10;

const MAX_SCORE_PATTERN = /^\d+(\.\d{1,2})?$/;

function toValidNumber(value: unknown): number | null {
  if (typeof value === "boolean" || value === null || value === undefined || value === "") {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function isValidMaxScoreInput(raw: string): boolean {
  const trimmed = raw.trim();
  if (!MAX_SCORE_PATTERN.test(trimmed)) {
    return false;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 999.99;
}

export function normalizeAiDraftRuleConfig(
  scoringType: GeneratedCriteriaScoringType,
  maxScore: number,
  prevRuleConfig?: Record<string, unknown> | null,
): Record<string, unknown> {
  const safeMax = Number.isFinite(maxScore) && maxScore >= 0 ? Number(maxScore.toFixed(2)) : 0;
  const prev = prevRuleConfig && typeof prevRuleConfig === "object" ? prevRuleConfig : {};

  if (scoringType === 1) {
    const prevType = typeof prev.type === "string" ? prev.type.trim().toUpperCase() : "";
    const prevScore = toValidNumber(prev.score ?? prev.fixed_score);
    const canPreserveScore =
      (!prevType || prevType === "FIXED") &&
      prevScore !== null &&
      prevScore >= 0 &&
      prevScore <= safeMax;
    return {
      type: "FIXED",
      score: canPreserveScore ? prevScore : safeMax,
    };
  }

  if (scoringType === 3) {
    const candidateRows = Array.isArray(prev.table)
      ? prev.table
      : Array.isArray(prev.brackets)
        ? prev.brackets
        : [];
    const validRows = candidateRows.filter(
      (row): row is Record<string, unknown> =>
        Boolean(row) && typeof row === "object" && !Array.isArray(row),
    );
    return {
      type: "LOOKUP_TABLE",
      table: validRows.length > 0 ? validRows : [{ label: "기본", score: safeMax }],
    };
  }

  const prevUnit = toValidNumber(prev.unit_score ?? prev.unit_rate);
  return {
    type: "HOURLY_ACCUMULATED",
    unit_score: prevUnit !== null && prevUnit > 0 ? prevUnit : 0.3,
    max_score: safeMax,
  };
}

/** 서버가 받지 않을 파일은 올리기 전에 알려 준다. */
export function pdfFileError(file: Pick<File, "name" | "size">): string | null {
  if (!file.name.toLowerCase().endsWith(".pdf")) {
    return "PDF 파일(.pdf)만 업로드할 수 있습니다.";
  }
  if (file.size > MAX_PDF_MB * 1024 * 1024) {
    return `PDF 파일 크기는 최대 ${MAX_PDF_MB}MB까지 지원합니다.`;
  }
  return null;
}

export type StoredPdfJob = { jobId: string; grade: number };

/** 창을 닫은 뒤 이어받을 분석 목록. 예전 형식은 분석 하나만 적었다. */
export function parseStoredPdfJobs(raw: string | null): StoredPdfJob[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return (Array.isArray(parsed) ? parsed : [parsed]).flatMap((entry) => {
      const { jobId, grade } = (entry ?? {}) as { jobId?: unknown; grade?: unknown };
      return typeof jobId === "string" && jobId
        ? [{ jobId, grade: typeof grade === "number" ? grade : 0 }]
        : [];
    });
  } catch {
    return [];
  }
}

/** PDF 여러 개에서 나온 초안을 하나로 잇는다. */
export function mergeCriteriaDrafts(drafts: GeneratedCriteriaDraft[]): GeneratedCriteriaDraft {
  if (drafts.length === 1) return drafts[0];
  return {
    ...drafts[0],
    extracted_pages: drafts.reduce((sum, draft) => sum + (draft.extracted_pages ?? 0), 0),
    warnings: [...new Set(drafts.flatMap((draft) => draft.warnings ?? []))],
    items: drafts.flatMap((draft) => draft.items ?? []),
  };
}

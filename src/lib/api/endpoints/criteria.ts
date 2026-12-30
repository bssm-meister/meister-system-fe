import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from "../client";
import type { Codebook, ThresholdMode, YearStatus, YearView } from "../types";

export type AreaCreateInput = {
  name: string;
  grade?: number;
  max_score: number;
  weight?: number;
  ratio?: number;
  display_order?: number;
  description?: string | null;
};

export type AreaUpdateInput = {
  name?: string;
  weight?: number;
  ratio?: number;
  max_score?: number;
  description?: string | null;
};

export type AreaWeightEntry = {
  area_id: number;
  weight: number;
};

export type AreaWeightBatchInput = {
  areas: AreaWeightEntry[];
};

export type AreaItemInput = {
  area_id?: number;
  name: string;
  category?: string | null;
  scoring_type: number;
  max_score: number;
  rule_config: Record<string, unknown>;
  display_order?: number;
  [key: string]: unknown;
};

export type TempItemInput = {
  area_id: number;
  name: string;
  max_score: number;
  target_grade?: number | null;
};

/** 급간은 백분율(PERCENT)이나 원점수(RAW_SCORE)로 보낸다 */
export type ThresholdInput = {
  area_id: number;
  grade: number;
  area_name?: string | null;
  mode?: ThresholdMode;
  s_threshold_pct?: number | null;
  a_threshold_pct?: number | null;
  b_threshold_pct?: number | null;
  s_min_score?: number | null;
  a_min_score?: number | null;
  b_min_score?: number | null;
};

export type ThresholdLevelInput = {
  area_id: number;
  grade_level: "S" | "A" | "B";
  min_score: number;
  max_score?: number | null;
};

export type ThresholdBatchInput = {
  year: number;
  grade?: number | null;
  mode?: ThresholdMode;
  thresholds: ThresholdInput[] | ThresholdLevelInput[];
};

export type ThresholdView = {
  area_id: number;
  grade: number;
  area_name?: string | null;
  s_threshold_pct: number;
  a_threshold_pct: number;
  b_threshold_pct: number;
  s_min_score?: number | null;
  a_min_score?: number | null;
  b_min_score?: number | null;
};

export type ThresholdSaveResult = {
  year: number;
  grade: number | null;
  saved_count: number;
  updated_at: string;
};

export type CriteriaItem = {
  item_id: number;
  area_id: number;
  name: string;
  scoring_type?: number;
  max_score?: number;
  is_active?: boolean;
  is_temporary?: boolean;
  rule_config?: Record<string, unknown>;
  [key: string]: unknown;
};

export type CriteriaArea = {
  area_id: number;
  name: string;
  area_name?: string;
  weight?: number | null;
  ratio?: number | null;
  max_score: number;
  display_order?: number;
  description?: string | null;
  items?: CriteriaItem[];
  [key: string]: unknown;
};

export type CriteriaTree = {
  year: number;
  grade?: number;
  areas: CriteriaArea[];
  [key: string]: unknown;
};

export type CreateYearInput = {
  year: number;
  status?: YearStatus;
};

export type ChangeYearInput = {
  status: YearStatus;
  is_activated?: boolean;
};

export type ChangedYear = {
  year: number;
  status: YearStatus;
  is_activated: boolean;
  updated_at: string;
};

export type DeletedYear = {
  year: number;
  deleted: boolean;
  deleted_at: string;
};

export type CopyYearResult = {
  target_year: number;
  source_year: number;
  copied_areas_count: number;
  copied_items_count: number;
  copied_teacher_mappings_count: number;
  copied_thresholds_count: number;
};

export const criteriaApi = {
  codebook: () => apiGet<Codebook>("/codebook"),

  listYears: () => apiGet<YearView[]>("/years"),

  createYear: (body: CreateYearInput) => apiPost<CreateYearInput>("/years", body),

  changeYear: (year: number, body: ChangeYearInput) =>
    apiPatch<ChangedYear>(`/years/${year}`, body),

  deleteYear: (year: number) =>
    apiDelete<DeletedYear>(`/years/${year}`),

  copyFromYear: (targetYear: number, sourceYear: number) =>
    apiPost<CopyYearResult>(`/years/${targetYear}/copy-from/${sourceYear}`),

  getTree: async (query?: { year?: number; grade?: number; include_inactive?: boolean }): Promise<CriteriaTree> => {
    const raw = await apiGet<CriteriaTree | CriteriaArea[]>("/criteria", query);
    const normalizeArea = (area: CriteriaArea): CriteriaArea => ({
      ...area,
      name: area.name ?? area.area_name ?? "",
    });
    if (Array.isArray(raw)) {
      return {
        year: query?.year ?? 0,
        grade: query?.grade,
        areas: raw.map(normalizeArea),
      };
    }
    return {
      ...raw,
      areas: Array.isArray(raw?.areas) ? raw.areas.map(normalizeArea) : [],
    };
  },

  createArea: (year: number, body: AreaCreateInput) =>
    apiPost<CriteriaArea>(`/years/${year}/criteria/areas`, body),

  updateArea: (areaId: number, body: AreaUpdateInput) =>
    apiPatch<CriteriaArea>(`/criteria/areas/${areaId}`, body),

  deleteArea: (areaId: number) =>
    apiDelete<unknown>(`/criteria/areas/${areaId}`),

  updateAreaWeights: (year: number, grade: number, body: AreaWeightBatchInput) =>
    apiPatch<unknown>(`/years/${year}/criteria/areas/weights`, body, { query: { grade } }),

  createItem: (areaId: number, body: AreaItemInput) =>
    apiPost<CriteriaItem>(`/criteria/areas/${areaId}/items`, body),

  updateItem: (itemId: number, body: Partial<AreaItemInput>) =>
    apiPatch<CriteriaItem>(`/criteria/items/${itemId}`, body),

  deleteItem: (itemId: number, hard = true) =>
    apiDelete<unknown>(`/criteria/items/${itemId}`, { query: hard ? { hard: true } : undefined }),

  createTemporaryItem: (body: TempItemInput) =>
    apiPost<CriteriaItem>("/criteria/items/temporary", body),

  getThresholds: (query: { year: number; grade?: number }) =>
    apiGet<ThresholdView[]>("/criteria/grade-thresholds", query),

  saveThresholds: (body: ThresholdBatchInput) =>
    apiPut<ThresholdSaveResult>("/criteria/grade-thresholds", body),

  deleteThreshold: (areaId: number, query: { year: number; grade: number }) =>
    apiDelete<unknown>(`/criteria/grade-thresholds/${areaId}`, { query }),
};

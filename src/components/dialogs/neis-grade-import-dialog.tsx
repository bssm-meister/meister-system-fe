"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FilePicker } from "@/components/ui/file-picker";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";
import { ApiError, criteriaApi, neisExcelApi, useAcademicYear } from "@/lib/api";
import type {
  AchievementKey,
  GradeAggregation,
  GradeImportResult,
  GradeMetric,
  GradePreview,
  GradePreviewItem,
  GradeSubjectInfo,
} from "@/lib/api/endpoints/neis-excel";
import { cn } from "@/lib/cn";

type FlatItem = {
  item_id: number;
  label: string;
  max_score: number;
};

export type NeisGradeImportDialogProps = {
  onClose?: () => void;
  onImported?: (result: GradeImportResult) => void;
};

const METRIC_OPTIONS: Array<{ value: GradeMetric; label: string; desc: string }> = [
  { value: "RAW_AVG", label: "원점수 단순 평균", desc: "선택 과목 원점수의 산술 평균" },
  {
    value: "RAW_WEIGHTED_AVG",
    label: "원점수 단위수 가중평균",
    desc: "이수단위(학점) 가중치를 적용한 평균",
  },
  { value: "SUBJECT_RAW", label: "단일 과목 원점수", desc: "선택한 1개 과목의 원점수 그대로" },
  { value: "ACHIEVEMENT", label: "성취도 배점표", desc: "A~E 성취도별 직접 지정 배점" },
  { value: "RANK_GRADE", label: "석차등급 배점표", desc: "1~9등급별 직접 지정 배점(공란 제외)" },
];

const ACHIEVEMENT_KEYS: AchievementKey[] = ["A", "B", "C", "D", "E"];
const RANK_KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

const DEFAULT_ACHIEVEMENT_SCORES: Record<AchievementKey, string> = {
  A: "100",
  B: "90",
  C: "80",
  D: "70",
  E: "60",
};

const DEFAULT_RANK_SCORES: Record<string, string> = {
  "1": "100",
  "2": "90",
  "3": "80",
  "4": "70",
  "5": "60",
  "6": "50",
  "7": "40",
  "8": "30",
  "9": "20",
};

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function parseNonNegative(raw: string | undefined): number | null {
  if (raw === undefined || raw.trim() === "") return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
}

function computePreviewScore(
  student: GradePreviewItem,
  subjectsByName: Map<string, GradeSubjectInfo>,
  config: {
    metric: GradeMetric;
    selectedSubjects: string[];
    scaleToMax: boolean;
    achievementScores: Partial<Record<AchievementKey, number>>;
    achievementAgg: GradeAggregation;
    rankScores: Record<string, number>;
    rankAgg: GradeAggregation;
    itemMaxScore: number;
  },
): number | null {
  const scoresByName = new Map(student.scores.map((sc) => [sc.name, sc]));
  let result: number | null = null;

  if (config.metric === "SUBJECT_RAW") {
    const subj = config.selectedSubjects[0];
    const raw = subj ? scoresByName.get(subj)?.raw_score : null;
    if (raw !== null && raw !== undefined) {
      result = config.scaleToMax ? (raw / 100) * config.itemMaxScore : raw;
    }
  } else if (config.metric === "RAW_AVG") {
    const raws = config.selectedSubjects
      .map((name) => scoresByName.get(name)?.raw_score)
      .filter((v): v is number => v !== null && v !== undefined);
    if (raws.length > 0) {
      const avg = raws.reduce((sum, v) => sum + v, 0) / raws.length;
      result = config.scaleToMax ? (avg / 100) * config.itemMaxScore : avg;
    }
  } else if (config.metric === "RAW_WEIGHTED_AVG") {
    let weightedSum = 0;
    let totalCredits = 0;
    for (const name of config.selectedSubjects) {
      const raw = scoresByName.get(name)?.raw_score;
      const credits = subjectsByName.get(name)?.credits ?? 0;
      if (raw === null || raw === undefined || credits <= 0) continue;
      weightedSum += raw * credits;
      totalCredits += credits;
    }
    if (totalCredits > 0) {
      const wavg = weightedSum / totalCredits;
      result = config.scaleToMax ? (wavg / 100) * config.itemMaxScore : wavg;
    }
  } else if (config.metric === "ACHIEVEMENT") {
    const pts: number[] = [];
    for (const name of config.selectedSubjects) {
      const ach = scoresByName.get(name)?.achievement?.toUpperCase() as AchievementKey | undefined;
      if (ach && config.achievementScores[ach] !== undefined) {
        pts.push(config.achievementScores[ach] as number);
      }
    }
    if (pts.length > 0) {
      const total = pts.reduce((sum, v) => sum + v, 0);
      result = config.achievementAgg === "SUM" ? total : total / pts.length;
    }
  } else if (config.metric === "RANK_GRADE") {
    const pts: number[] = [];
    for (const name of config.selectedSubjects) {
      const rg = scoresByName.get(name)?.rank_grade;
      if (rg === null || rg === undefined) continue;
      const key = String(rg);
      if (config.rankScores[key] !== undefined) {
        pts.push(config.rankScores[key]);
      }
    }
    if (pts.length > 0) {
      const total = pts.reduce((sum, v) => sum + v, 0);
      result = config.rankAgg === "SUM" ? total : total / pts.length;
    }
  }

  if (result === null) return null;
  const maxCap = config.itemMaxScore > 0 ? config.itemMaxScore : result;
  return round2(Math.min(Math.max(result, 0), maxCap));
}

/**
 * NEIS 학기말 성적 종합일람표 2단계 일괄 등록 다이얼로그 (관리자 설정형).
 * - registry.ts 등록 모드 및 인라인 controlled 모드(onClose 전달)를 모두 지원한다.
 */
export default function NeisGradeImportDialog({
  onClose,
  onImported,
}: NeisGradeImportDialogProps = {}) {
  const dialog = useDialog();
  const { year } = useAcademicYear();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<GradePreview | null>(null);
  const [result, setResult] = useState<GradeImportResult | null>(null);

  const [items, setItems] = useState<FlatItem[]>([]);
  const [isLoadingItems, setIsLoadingItems] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string>("");
  const [metric, setMetric] = useState<GradeMetric>("RAW_AVG");
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [scaleToMax, setScaleToMax] = useState(true);
  const [achievementInputs, setAchievementInputs] = useState<Record<AchievementKey, string>>(
    DEFAULT_ACHIEVEMENT_SCORES,
  );
  const [achievementAgg, setAchievementAgg] = useState<GradeAggregation>("AVG");
  const [rankInputs, setRankInputs] = useState<Record<string, string>>(DEFAULT_RANK_SCORES);
  const [rankAgg, setRankAgg] = useState<GradeAggregation>("AVG");

  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClose = onClose ?? dialog.close;

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (!el.open) el.showModal();
    return () => {
      if (el.open) el.close();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      setIsLoadingItems(true);
      void (async () => {
        try {
          const tree = await criteriaApi.getTree({ year });
          const rawAreas: Array<Record<string, unknown>> = Array.isArray(tree)
            ? (tree as Array<Record<string, unknown>>)
            : Array.isArray(tree?.areas)
              ? (tree.areas as Array<Record<string, unknown>>)
              : [];
          const flat: FlatItem[] = [];
          for (const area of rawAreas) {
            const areaLabel = String(area.area_name ?? area.name ?? "영역");
            const areaItems = Array.isArray(area.items)
              ? (area.items as Array<Record<string, unknown>>)
              : [];
            for (const item of areaItems) {
              const id = Number(item.item_id);
              if (!Number.isFinite(id) || id <= 0) continue;
              const maxScore = Number(item.max_score ?? 100);
              const itemName = String(item.name ?? `항목 #${id}`);
              flat.push({
                item_id: id,
                label: `[${areaLabel}] ${itemName} (만점 ${maxScore})`,
                max_score: Number.isFinite(maxScore) && maxScore > 0 ? maxScore : 100,
              });
            }
          }
          if (!cancelled) {
            setItems(flat);
            if (flat.length > 0) setSelectedItemId(String(flat[0].item_id));
          }
        } catch {
          // 항목 목록 실패 시 비워두고 에러 안내
        } finally {
          if (!cancelled) setIsLoadingItems(false);
        }
      })();
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [year]);

  const subjectsByName = useMemo(() => {
    const map = new Map<string, GradeSubjectInfo>();
    for (const s of preview?.subjects ?? []) {
      map.set(s.name, s);
    }
    return map;
  }, [preview]);

  const currentItem = useMemo(
    () => items.find((i) => String(i.item_id) === selectedItemId) ?? null,
    [items, selectedItemId],
  );

  const parsedAchievementScores = useMemo(() => {
    const map: Partial<Record<AchievementKey, number>> = {};
    for (const key of ACHIEVEMENT_KEYS) {
      const val = parseNonNegative(achievementInputs[key]);
      if (val !== null) map[key] = val;
    }
    return map;
  }, [achievementInputs]);

  const parsedRankScores = useMemo(() => {
    const map: Record<string, number> = {};
    for (const key of RANK_KEYS) {
      const val = parseNonNegative(rankInputs[key]);
      if (val !== null) map[key] = val;
    }
    return map;
  }, [rankInputs]);

  const previewScores = useMemo(() => {
    if (!preview) return [];
    const maxScore = currentItem?.max_score ?? 100;
    return preview.items.map((student) => ({
      student,
      computed: computePreviewScore(student, subjectsByName, {
        metric,
        selectedSubjects,
        scaleToMax,
        achievementScores: parsedAchievementScores,
        achievementAgg,
        rankScores: parsedRankScores,
        rankAgg,
        itemMaxScore: maxScore,
      }),
    }));
  }, [
    achievementAgg,
    currentItem?.max_score,
    metric,
    parsedAchievementScores,
    parsedRankScores,
    preview,
    rankAgg,
    scaleToMax,
    selectedSubjects,
    subjectsByName,
  ]);

  function handleFileSelect(selected: File | null) {
    setError(null);
    if (!selected) {
      setFile(null);
      return;
    }
    if (!selected.name.toLowerCase().endsWith(".xlsx")) {
      setFile(null);
      setError(".xlsx 형식의 Excel 파일만 업로드할 수 있습니다.");
      return;
    }
    if (selected.size > 2 * 1024 * 1024) {
      setFile(null);
      setError("파일 크기는 2MB 이하여야 합니다.");
      return;
    }
    setFile(selected);
  }

  async function handlePreview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || isBusy) return;
    setIsBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await neisExcelApi.previewGrades(file, year);
      setPreview(res);
      setSelectedSubjects(res.subjects.map((s) => s.name));
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "성적 종합일람표 미리보기 분석 중 오류가 발생했습니다.",
      );
    } finally {
      setIsBusy(false);
    }
  }

  function handleMetricChange(nextMetric: GradeMetric) {
    setMetric(nextMetric);
    if (nextMetric === "SUBJECT_RAW" && selectedSubjects.length > 1) {
      setSelectedSubjects([selectedSubjects[0]]);
    }
  }

  function toggleSubject(subjectName: string) {
    if (metric === "SUBJECT_RAW") {
      setSelectedSubjects([subjectName]);
      return;
    }
    setSelectedSubjects((prev) =>
      prev.includes(subjectName) ? prev.filter((name) => name !== subjectName) : [...prev, subjectName],
    );
  }

  async function handleConfirm() {
    if (!preview || isBusy) return;
    setError(null);
    const itemId = Number(selectedItemId);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      setError("점수를 반영할 평가 항목을 선택해 주세요.");
      return;
    }
    if (selectedSubjects.length === 0) {
      setError("최소 1개 이상의 대상 과목을 선택해 주세요.");
      return;
    }
    if (metric === "SUBJECT_RAW" && selectedSubjects.length !== 1) {
      setError("단일 과목 원점수 모드에서는 과목을 정확히 1개만 선택해 주세요.");
      return;
    }
    if (metric === "ACHIEVEMENT" && Object.keys(parsedAchievementScores).length === 0) {
      setError("성취도(A~E) 배점을 최소 1개 이상 입력해 주세요.");
      return;
    }
    if (metric === "RANK_GRADE" && Object.keys(parsedRankScores).length === 0) {
      setError("석차등급(1~9) 배점을 최소 1개 이상 입력해 주세요.");
      return;
    }

    setIsBusy(true);
    try {
      const res = await neisExcelApi.confirmGrades({
        preview_token: preview.preview_token,
        item_id: itemId,
        metric,
        selected_subjects: selectedSubjects,
        scale_to_max:
          metric === "RAW_AVG" || metric === "RAW_WEIGHTED_AVG" || metric === "SUBJECT_RAW"
            ? scaleToMax
            : false,
        achievement_scores: metric === "ACHIEVEMENT" ? parsedAchievementScores : null,
        achievement_aggregation: achievementAgg,
        rank_grade_scores: metric === "RANK_GRADE" ? parsedRankScores : null,
        rank_grade_aggregation: rankAgg,
      });
      setResult(res);
      onImported?.(res);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "성적 기반 실적 반영 중 오류가 발생했습니다.",
      );
    } finally {
      setIsBusy(false);
    }
  }

  function resetAll() {
    setPreview(null);
    setResult(null);
    setFile(null);
    setSelectedSubjects([]);
    setError(null);
  }

  const isRawMetric =
    metric === "RAW_AVG" || metric === "RAW_WEIGHTED_AVG" || metric === "SUBJECT_RAW";

  return (
    <dialog
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="neis-grade-title"
      aria-describedby="neis-grade-desc"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
      className="m-auto w-full max-w-[820px] max-h-[calc(100dvh-48px)] flex flex-col overflow-y-auto bg-surface-container-high text-on-surface shadow-xl rounded-[28px] p-gutter-lg gap-gutter-md animate-dialog-in backdrop:bg-black/[0.32]"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs min-w-0">
          <h1 id="neis-grade-title" className="font-headline text-headline-md text-on-surface">
            NEIS 성적 종합일람표 일괄 반영
          </h1>
          <p id="neis-grade-desc" className="font-body text-body-sm text-on-surface-variant">
            학기말 성적 종합일람표(.xlsx)를 분석하고 과목·채점 기준을 설정해 {year}학년도 인증
            점수로 반영합니다.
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

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
        >
          <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
          <span className="min-w-0 break-words">{error}</span>
        </div>
      ) : null}

      {result ? (
        <div className="flex flex-col gap-gutter-md">
          <div className="rounded-md bg-success-container/50 px-gutter-md py-gutter-sm flex flex-wrap items-center gap-gutter-xs font-body text-body-sm tabular-nums">
            <Icon name="check_circle" className="text-[18px] text-success shrink-0" />
            <strong className="text-on-success-container">성적 실적 반영 완료</strong>
            <Badge tone="success">반영 성공 {result.success_count}</Badge>
            <Badge tone="pending">미기재 건너뜀 {result.skipped_count}</Badge>
            <Badge tone={result.failed_count > 0 ? "error" : "pending"}>
              오류 {result.failed_count}
            </Badge>
            <span className="text-on-surface-variant ml-auto font-mono text-mono-sm">
              배치 #{result.batch_id}
            </span>
          </div>
          {result.errors.length > 0 ? (
            <div className="rounded-md bg-surface-container-lowest border border-outline-variant/40 overflow-x-auto max-h-56 overflow-y-auto">
              <table className="w-full border-collapse text-left">
                <thead className="bg-surface-container-low/70 border-b border-outline-variant/40">
                  <tr>
                    <th className="px-gutter-md py-gutter-xs font-label text-label-md text-on-surface-variant">
                      학생 ID
                    </th>
                    <th className="px-gutter-md py-gutter-xs font-label text-label-md text-on-surface-variant">
                      이름
                    </th>
                    <th className="px-gutter-md py-gutter-xs font-label text-label-md text-on-surface-variant">
                      사유
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/30">
                  {result.errors.map((err, idx) => (
                    <tr key={`${err.student_id}-${idx}`}>
                      <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm tabular-nums">
                        {err.student_id}
                      </td>
                      <td className="px-gutter-md py-gutter-sm font-body text-body-sm">
                        {err.student_name ?? "—"}
                      </td>
                      <td className="px-gutter-md py-gutter-sm font-body text-body-sm text-error">
                        {err.reason}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
            <Button variant="secondary" size="compact" pill onClick={resetAll}>
              다른 파일 올리기
            </Button>
            <Button variant="primary" size="md" pill onClick={handleClose}>
              확인
            </Button>
          </footer>
        </div>
      ) : !preview ? (
        <form
          aria-busy={isBusy}
          onSubmit={(e) => void handlePreview(e)}
          className="flex flex-col gap-gutter-md"
        >
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="neis-grade-file" className="font-label text-label-md text-on-surface">
              NEIS 학기말 성적 종합일람표 (.xlsx, 최대 2MB)
            </label>
            <FilePicker
              id="neis-grade-file"
              accept=".xlsx"
              file={file}
              onChange={handleFileSelect}
              placeholder="학기말 성적 종합일람표(.xlsx)를 선택하세요"
              hint="최대 2MB"
            />
          </div>
          <div
            role="note"
            className="rounded-md bg-info-container/60 px-gutter-md py-gutter-sm font-body text-body-sm text-on-info-container"
          >
            미리보기 단계에서는 DB에 저장하지 않습니다. 학년·반·과목·성적 블록을 파싱한 뒤 다음
            단계에서 평가 항목과 채점 기준을 자유롭게 설정할 수 있습니다.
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
              disabled={isBusy || !file}
              className="gap-gutter-sm"
            >
              <Icon name="preview" className="text-[18px]" />
              {isBusy ? "분석 중..." : "미리보기 분석"}
            </Button>
          </footer>
        </form>
      ) : (
        <div aria-busy={isBusy} className="flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-xs rounded-md bg-surface-container-low px-gutter-md py-gutter-sm tabular-nums">
            <Badge tone="serenity">
              {preview.detected_year ?? preview.year}학년도{" "}
              {preview.detected_semester ? `${preview.detected_semester}학기` : ""} ·{" "}
              {preview.grade}학년 {preview.class_no}반
            </Badge>
            <Badge tone="success">매칭 {preview.matched_count}명</Badge>
            <Badge tone={preview.unmatched_count > 0 ? "warning" : "pending"}>
              미매칭 {preview.unmatched_count}명
            </Badge>
            <Badge tone="info">성적 보유 {preview.scored_students}명</Badge>
            {preview.empty_students > 0 ? (
              <Badge tone="pending">미기재 {preview.empty_students}명</Badge>
            ) : null}
            <button
              type="button"
              onClick={resetAll}
              className="ml-auto font-label text-label-md text-primary hover:underline"
            >
              파일 변경
            </button>
          </div>

          <div className="grid md:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="neis-grade-item" className="font-label text-label-md text-on-surface">
                반영할 평가 항목 (item_id)
              </label>
              <select
                id="neis-grade-item"
                value={selectedItemId}
                disabled={isLoadingItems || items.length === 0}
                onChange={(e) => setSelectedItemId(e.target.value)}
                className="w-full min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm disabled:bg-surface-container"
              >
                {isLoadingItems ? (
                  <option value="">항목 불러오는 중...</option>
                ) : items.length === 0 ? (
                  <option value="">조회된 항목이 없습니다</option>
                ) : (
                  items.map((item) => (
                    <option key={item.item_id} value={item.item_id}>
                      {item.label}
                    </option>
                  ))
                )}
              </select>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="neis-grade-metric" className="font-label text-label-md text-on-surface">
                채점 기준 (metric)
              </label>
              <select
                id="neis-grade-metric"
                value={metric}
                onChange={(e) => handleMetricChange(e.target.value as GradeMetric)}
                className="w-full min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm"
              >
                {METRIC_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label} ({opt.value})
                  </option>
                ))}
              </select>
              <span className="font-body text-body-sm text-on-surface-variant">
                {METRIC_OPTIONS.find((opt) => opt.value === metric)?.desc}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-on-surface">
                대상 과목 선택 ({selectedSubjects.length}/{preview.subjects.length})
              </span>
              {metric !== "SUBJECT_RAW" ? (
                <div className="flex items-center gap-gutter-xs">
                  <button
                    type="button"
                    onClick={() => setSelectedSubjects(preview.subjects.map((s) => s.name))}
                    className="font-label text-label-sm text-primary hover:underline"
                  >
                    전체 선택
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedSubjects([])}
                    className="font-label text-label-sm text-on-surface-variant hover:underline"
                  >
                    해제
                  </button>
                </div>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-gutter-xs rounded-md bg-surface-container-low p-gutter-sm">
              {preview.subjects.map((subject) => {
                const checked = selectedSubjects.includes(subject.name);
                return (
                  <label
                    key={subject.name}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-gutter-sm py-1.5 rounded-sm border font-label text-label-sm cursor-pointer transition-colors",
                      checked
                        ? "border-primary bg-primary-soft text-primary"
                        : "border-outline-variant/60 bg-surface-container-lowest text-on-surface",
                    )}
                  >
                    <input
                      type={metric === "SUBJECT_RAW" ? "radio" : "checkbox"}
                      name="neis-grade-subject"
                      checked={checked}
                      onChange={() => toggleSubject(subject.name)}
                      className="accent-primary"
                    />
                    <span>{subject.name}</span>
                    <span className="font-mono text-mono-sm opacity-80">{subject.credits}단위</span>
                    {!subject.has_rank_grade ? (
                      <Badge tone="warning" size="sm">
                        석차등급 없음
                      </Badge>
                    ) : null}
                  </label>
                );
              })}
            </div>
          </div>

          {isRawMetric ? (
            <label className="inline-flex items-center gap-gutter-xs font-body text-body-sm text-on-surface cursor-pointer">
              <input
                type="checkbox"
                checked={scaleToMax}
                onChange={(e) => setScaleToMax(e.target.checked)}
                className="rounded border-outline-variant accent-primary"
              />
              <span>
                항목 만점 비율 환산 (scale_to_max)
                {currentItem ? ` — 100점 → ${currentItem.max_score}점 기준` : ""}
              </span>
            </label>
          ) : null}

          {metric === "ACHIEVEMENT" ? (
            <div className="rounded-md bg-surface-container-low p-gutter-sm flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-md text-on-surface">
                  성취도별 배점 (A~E)
                </span>
                <div className="inline-flex items-center gap-gutter-xs">
                  {(["AVG", "SUM"] as const).map((agg) => (
                    <button
                      key={agg}
                      type="button"
                      onClick={() => setAchievementAgg(agg)}
                      className={cn(
                        "px-gutter-sm py-1 rounded-sm font-label text-label-sm border",
                        achievementAgg === agg
                          ? "border-primary bg-primary text-on-primary"
                          : "border-outline-variant/60 bg-surface-container-lowest text-on-surface",
                      )}
                    >
                      {agg === "AVG" ? "평균 (AVG)" : "합계 (SUM)"}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-5 gap-gutter-xs">
                {ACHIEVEMENT_KEYS.map((key) => (
                  <label key={key} className="flex flex-col gap-0.5 font-label text-label-sm">
                    {key}
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={achievementInputs[key]}
                      onChange={(e) =>
                        setAchievementInputs((prev) => ({ ...prev, [key]: e.target.value }))
                      }
                      className="min-h-9 px-gutter-xs rounded-sm border border-outline-variant/60 bg-surface-container-lowest tabular-nums"
                    />
                  </label>
                ))}
              </div>
            </div>
          ) : null}

          {metric === "RANK_GRADE" ? (
            <div className="rounded-md bg-surface-container-low p-gutter-sm flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-md text-on-surface">
                  석차등급별 배점 (1~9등급 · 공란 과목 자동 제외)
                </span>
                <div className="inline-flex items-center gap-gutter-xs">
                  {(["AVG", "SUM"] as const).map((agg) => (
                    <button
                      key={agg}
                      type="button"
                      onClick={() => setRankAgg(agg)}
                      className={cn(
                        "px-gutter-sm py-1 rounded-sm font-label text-label-sm border",
                        rankAgg === agg
                          ? "border-primary bg-primary text-on-primary"
                          : "border-outline-variant/60 bg-surface-container-lowest text-on-surface",
                      )}
                    >
                      {agg === "AVG" ? "평균 (AVG)" : "합계 (SUM)"}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-5 sm:grid-cols-9 gap-gutter-xs">
                {RANK_KEYS.map((key) => (
                  <label key={key} className="flex flex-col gap-0.5 font-label text-label-sm">
                    {key}등급
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={rankInputs[key]}
                      onChange={(e) =>
                        setRankInputs((prev) => ({ ...prev, [key]: e.target.value }))
                      }
                      className="min-h-9 px-gutter-xs rounded-sm border border-outline-variant/60 bg-surface-container-lowest tabular-nums"
                    />
                  </label>
                ))}
              </div>
            </div>
          ) : null}

          <div className="rounded-md bg-surface-container-lowest border border-outline-variant/40 overflow-x-auto max-h-60 overflow-y-auto">
            <table className="w-full border-collapse text-left">
              <thead className="sticky top-0 bg-surface-container-low border-b border-outline-variant/40">
                <tr>
                  <th className="px-gutter-md py-gutter-xs font-label text-label-md text-on-surface-variant">
                    번호
                  </th>
                  <th className="px-gutter-md py-gutter-xs font-label text-label-md text-on-surface-variant">
                    이름
                  </th>
                  <th className="px-gutter-md py-gutter-xs font-label text-label-md text-on-surface-variant">
                    성적 상태
                  </th>
                  <th className="px-gutter-md py-gutter-xs font-label text-label-md text-on-surface-variant text-right">
                    산출 예상 점수
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30 tabular-nums">
                {previewScores.map(({ student, computed }) => (
                  <tr key={student.student_id}>
                    <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm">
                      {student.number}
                    </td>
                    <td className="px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface">
                      {student.name}
                    </td>
                    <td className="px-gutter-md py-gutter-sm">
                      {student.has_scores ? (
                        <Badge tone="success" size="sm">
                          보유
                        </Badge>
                      ) : (
                        <Badge tone="pending" size="sm">
                          미기재
                        </Badge>
                      )}
                    </td>
                    <td className="px-gutter-md py-gutter-sm font-title text-title-md text-primary text-right">
                      {computed !== null ? `${computed}점` : "제외"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {preview.unmatched.length > 0 ? (
            <div className="rounded-md bg-warning-container/60 px-gutter-md py-gutter-sm font-body text-body-sm text-on-warning-container">
              <strong>미매칭 학생 {preview.unmatched.length}명:</strong>{" "}
              {preview.unmatched
                .map((u) => `${u.grade}-${u.class_no} ${u.number}번 ${u.name}(${u.reason})`)
                .join(", ")}
            </div>
          ) : null}

          <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
            <Button variant="text" size="compact" pill onClick={handleClose}>
              취소
            </Button>
            <Button
              variant="primary"
              size="md"
              pill
              disabled={isBusy || selectedSubjects.length === 0 || !selectedItemId}
              onClick={() => void handleConfirm()}
              className="gap-gutter-sm"
            >
              <Icon name="check_circle" className="text-[18px]" />
              {isBusy ? "반영 중..." : "성적 점수 일괄 반영"}
            </Button>
          </footer>
        </div>
      )}
    </dialog>
  );
}

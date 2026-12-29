"use client";

import { useMemo, useState } from "react";
import {
  checkXlsxFile,
  ImportErrorTable,
  ImportItemSelect,
  useImportItems,
  YearMismatchCheck,
  type ImportItem,
} from "@/components/dialogs/import-parts";
import { ErrorNotice } from "@/components/ui/error-notice";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FilePicker } from "@/components/ui/file-picker";
import { Icon } from "@/components/ui/icon";
import { ApiError, neisExcelApi, useAcademicYear } from "@/lib/api";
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
import { notifyDataChanged } from "@/lib/data-events";

const METRIC_OPTIONS: Array<{ value: GradeMetric; label: string; desc: string }> = [
  { value: "RAW_AVG", label: "원점수 평균", desc: "고른 과목의 원점수를 평균 냅니다." },
  {
    value: "RAW_WEIGHTED_AVG",
    label: "원점수 가중 평균",
    desc: "단위수가 큰 과목일수록 더 크게 반영해 평균 냅니다.",
  },
  { value: "SUBJECT_RAW", label: "한 과목 원점수", desc: "고른 과목 하나의 원점수를 씁니다." },
  { value: "ACHIEVEMENT", label: "성취도별 점수", desc: "성취도 A~E마다 정한 점수를 씁니다." },
  {
    value: "RANK_GRADE",
    label: "석차등급별 점수",
    desc: "1~9등급마다 정한 점수를 씁니다. 석차등급이 없는 과목은 뺍니다.",
  },
];

const ACHIEVEMENT_KEYS: AchievementKey[] = ["A", "B", "C", "D", "E"];
const RANK_KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

/** 처음 채워 두는 배점. 항목 만점을 1로 본 비율이다. */
const ACHIEVEMENT_RATIOS: Record<AchievementKey, number> = { A: 1, B: 0.9, C: 0.8, D: 0.7, E: 0.6 };
const RANK_RATIOS: Record<string, number> = {
  "1": 1,
  "2": 0.9,
  "3": 0.8,
  "4": 0.7,
  "5": 0.6,
  "6": 0.5,
  "7": 0.4,
  "8": 0.3,
  "9": 0.2,
};

function scaleRatios<K extends string>(ratios: Record<K, number>, max: number) {
  return Object.fromEntries(
    Object.entries<number>(ratios).map(([key, ratio]) => [key, String(round2(ratio * max))]),
  ) as Record<K, string>;
}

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
    /** 만점을 모르면 null. 이때는 만점에 맞춰 환산하거나 자를 수 없다. */
    itemMaxScore: number | null;
  },
): number | null {
  const scoresByName = new Map(student.scores.map((sc) => [sc.name, sc]));
  const maxScore = config.itemMaxScore;
  const scale = config.scaleToMax && maxScore !== null ? maxScore / 100 : 1;
  let result: number | null = null;

  if (config.metric === "SUBJECT_RAW") {
    const subj = config.selectedSubjects[0];
    const raw = subj ? scoresByName.get(subj)?.raw_score : null;
    if (raw !== null && raw !== undefined) {
      result = raw * scale;
    }
  } else if (config.metric === "RAW_AVG") {
    const raws = config.selectedSubjects
      .map((name) => scoresByName.get(name)?.raw_score)
      .filter((v): v is number => v !== null && v !== undefined);
    if (raws.length > 0) {
      result = (raws.reduce((sum, v) => sum + v, 0) / raws.length) * scale;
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
    if (totalCredits > 0) result = (weightedSum / totalCredits) * scale;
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
  return round2(Math.min(Math.max(result, 0), maxScore ?? result));
}

function AggregationToggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: GradeAggregation;
  onChange: (value: GradeAggregation) => void;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex items-center gap-gutter-xs">
      {(["AVG", "SUM"] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className={cn(
            "inline-flex items-center gap-1 px-gutter-sm min-h-9 rounded-sm font-label text-label-sm border focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary",
            value === option
              ? "border-primary bg-primary text-on-primary"
              : "border-outline-variant/60 bg-surface-container-lowest text-on-surface",
          )}
        >
          {value === option ? <Icon name="check" className="text-[14px]" /> : null}
          {option === "AVG" ? "과목 평균" : "과목 합계"}
        </button>
      ))}
    </div>
  );
}

type NeisGradeImportDialogProps = {
  onClose: () => void;
};

/** 나이스 학기말 성적 종합일람표를 읽어 평가 항목 하나의 점수로 반영한다. */
export default function NeisGradeImportDialog({ onClose }: NeisGradeImportDialogProps) {
  const { year } = useAcademicYear();

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<GradePreview | null>(null);
  const [result, setResult] = useState<GradeImportResult | null>(null);

  const itemSource = useImportItems(year, preview?.grade ?? null);
  const [selectedItem, setSelectedItem] = useState<ImportItem | null>(null);
  const [isMismatchConfirmed, setIsMismatchConfirmed] = useState(false);
  const [metric, setMetric] = useState<GradeMetric>("RAW_AVG");
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [scaleToMax, setScaleToMax] = useState(true);
  const [achievementInputs, setAchievementInputs] = useState(() =>
    scaleRatios(ACHIEVEMENT_RATIOS, 100),
  );
  const [achievementAgg, setAchievementAgg] = useState<GradeAggregation>("AVG");
  const [rankInputs, setRankInputs] = useState(() => scaleRatios(RANK_RATIOS, 100));
  const [rankAgg, setRankAgg] = useState<GradeAggregation>("AVG");

  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const subjectsByName = useMemo(
    () => new Map((preview?.subjects ?? []).map((subject) => [subject.name, subject])),
    [preview],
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

  const previewScores = useMemo(
    () =>
      (preview?.items ?? []).map((student) => ({
        student,
        computed: computePreviewScore(student, subjectsByName, {
          metric,
          selectedSubjects,
          scaleToMax,
          achievementScores: parsedAchievementScores,
          achievementAgg,
          rankScores: parsedRankScores,
          rankAgg,
          itemMaxScore: selectedItem?.maxScore ?? null,
        }),
      })),
    [
      achievementAgg,
      metric,
      parsedAchievementScores,
      parsedRankScores,
      preview,
      rankAgg,
      scaleToMax,
      selectedItem,
      selectedSubjects,
      subjectsByName,
    ],
  );

  const isRawMetric =
    metric === "RAW_AVG" || metric === "RAW_WEIGHTED_AVG" || metric === "SUBJECT_RAW";
  const maxScore = selectedItem?.maxScore ?? null;
  const highestInput = Math.max(
    0,
    ...Object.values(metric === "ACHIEVEMENT" ? parsedAchievementScores : parsedRankScores),
  );
  const exceedsMax = !isRawMetric && maxScore !== null && highestInput > maxScore;

  const fileYear = preview?.detected_year ?? null;
  const hasYearMismatch = preview !== null && fileYear !== null && fileYear !== preview.year;

  function handleFileSelect(selected: File | null) {
    const problem = selected ? checkXlsxFile(selected) : null;
    setError(problem);
    setFile(problem ? null : selected);
  }

  async function handlePreview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || isBusy) return;
    setIsBusy(true);
    setError(null);
    try {
      const res = await neisExcelApi.previewGrades(file, year);
      setPreview(res);
      setSelectedSubjects(
        metric === "SUBJECT_RAW"
          ? res.subjects.slice(0, 1).map((s) => s.name)
          : res.subjects.map((s) => s.name),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "성적 파일을 읽지 못했습니다.");
    } finally {
      setIsBusy(false);
    }
  }

  function handleItemChange(item: ImportItem | null) {
    setSelectedItem(item);
    if (item?.maxScore) {
      setAchievementInputs(scaleRatios(ACHIEVEMENT_RATIOS, item.maxScore));
      setRankInputs(scaleRatios(RANK_RATIOS, item.maxScore));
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
      prev.includes(subjectName)
        ? prev.filter((name) => name !== subjectName)
        : [...prev, subjectName],
    );
  }

  async function handleConfirm() {
    if (!preview || !selectedItem || isBusy) return;
    setError(null);
    if (selectedSubjects.length === 0) {
      setError("반영할 과목을 하나 이상 골라 주세요.");
      return;
    }
    if (metric === "ACHIEVEMENT" && Object.keys(parsedAchievementScores).length === 0) {
      setError("성취도별 점수를 하나 이상 입력해 주세요.");
      return;
    }
    if (metric === "RANK_GRADE" && Object.keys(parsedRankScores).length === 0) {
      setError("석차등급별 점수를 하나 이상 입력해 주세요.");
      return;
    }

    setIsBusy(true);
    try {
      const res = await neisExcelApi.confirmGrades({
        preview_token: preview.preview_token,
        item_id: Number(selectedItem.id),
        metric,
        selected_subjects: selectedSubjects,
        scale_to_max: isRawMetric ? scaleToMax : false,
        achievement_scores: metric === "ACHIEVEMENT" ? parsedAchievementScores : null,
        achievement_aggregation: achievementAgg,
        rank_grade_scores: metric === "RANK_GRADE" ? parsedRankScores : null,
        rank_grade_aggregation: rankAgg,
      });
      setResult(res);
      if (res.success_count > 0) notifyDataChanged("submissions");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "성적을 점수로 반영하지 못했습니다.");
    } finally {
      setIsBusy(false);
    }
  }

  function resetAll() {
    setPreview(null);
    setResult(null);
    setFile(null);
    setSelectedItem(null);
    setSelectedSubjects([]);
    setIsMismatchConfirmed(false);
    setError(null);
  }

  // 결과 화면은 틀을 새로 만든다. 앞에서 입력한 내용 때문에 닫을 때 "저장하지 않고"를 묻지 않게 한다.
  if (result) {
    const students = new Map(preview?.items.map((item) => [item.student_id, item]));
    return (
      <DialogFrame
        key="result"
        labelledBy="neis-grade-result-title"
        onClose={onClose}
        className="max-w-[820px]"
      >
        <DialogHeader
          titleId="neis-grade-result-title"
          title={
            result.success_count === 0
              ? "반영된 점수가 없습니다"
              : result.failed_count > 0
                ? "일부 학생만 반영했습니다"
                : "성적을 점수로 반영했습니다"
          }
          icon={result.failed_count > 0 || result.success_count === 0 ? "warning" : "check_circle"}
          tone={result.failed_count > 0 || result.success_count === 0 ? "warning" : "success"}
        />
        <div role="status" className="flex flex-wrap items-center gap-gutter-xs tabular-nums">
          <Badge tone="serenity">{result.year}학년도</Badge>
          <Badge tone="success">반영 {result.success_count}명</Badge>
          <Badge tone="pending">성적이 없어 제외 {result.skipped_count}명</Badge>
          <Badge tone={result.failed_count > 0 ? "error" : "pending"}>
            실패 {result.failed_count}명
          </Badge>
        </div>
        {result.errors.length > 0 ? (
          <ImportErrorTable
            subject="학생"
            rows={result.errors.map((item) => {
              const student = students.get(item.student_id);
              const name = item.student_name ?? student?.name ?? "이름을 알 수 없는 학생";
              return { name: student ? `${student.number}번 ${name}` : name, reason: item.reason };
            })}
          />
        ) : null}
        <DialogFooter>
          <Button variant="secondary" size="compact" pill onClick={resetAll}>
            다른 파일 올리기
          </Button>
          <Button variant="primary" size="md" pill closesDialog>
            확인
          </Button>
        </DialogFooter>
      </DialogFrame>
    );
  }

  const headClass =
    "px-gutter-sm md:px-gutter-md py-gutter-xs font-label text-label-md text-on-surface-variant whitespace-nowrap";
  const cellClass = "px-gutter-sm md:px-gutter-md py-gutter-sm";

  return (
    <DialogFrame
      key="form"
      labelledBy="neis-grade-title"
      describedBy="neis-grade-desc"
      busy={isBusy}
      onClose={onClose}
      className="max-w-[820px]"
    >
      <DialogHeader
        titleId="neis-grade-title"
        title="성적 종합일람표 올리기"
        descriptionId="neis-grade-desc"
        description={`과목과 채점 기준을 골라 ${year}학년도 점수로 반영합니다.`}
      />

      {!preview ? (
        <form
          aria-busy={isBusy}
          onSubmit={(e) => void handlePreview(e)}
          className="flex flex-col gap-gutter-md"
        >
          {error ? <ErrorNotice>{error}</ErrorNotice> : null}
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="neis-grade-file" className="font-label text-label-md text-on-surface">
              나이스 학기말 성적 종합일람표
            </label>
            <FilePicker
              id="neis-grade-file"
              accept=".xlsx"
              file={file}
              onChange={handleFileSelect}
              disabled={isBusy}
              placeholder="성적 종합일람표 선택"
              hint=".xlsx · 최대 2MB"
            />
          </div>
          <p className="font-body text-body-sm text-on-surface-variant">
            나이스에서 받은 파일을 고치지 않고 그대로 올리세요. 다음 단계에서 내용을 확인하기
            전에는 저장하지 않습니다.
          </p>
          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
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
              {isBusy ? "파일을 읽는 중..." : "내용 확인"}
            </Button>
          </DialogFooter>
        </form>
      ) : (
        <div aria-busy={isBusy} className="flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-xs rounded-md bg-surface-container-low px-gutter-md py-gutter-sm tabular-nums">
            <Badge tone="serenity">
              {preview.grade}학년 {preview.class_no}반
            </Badge>
            {fileYear !== null ? (
              <Badge tone={hasYearMismatch ? "warning" : "serenity"}>
                파일 {fileYear}학년도
                {preview.detected_semester ? ` ${preview.detected_semester}학기` : ""}
              </Badge>
            ) : null}
            <Badge tone="success">확인된 학생 {preview.matched_count}명</Badge>
            <Badge tone={preview.unmatched_count > 0 ? "warning" : "pending"}>
              명단에 없음 {preview.unmatched_count}명
            </Badge>
            {preview.empty_students > 0 ? (
              <Badge tone="pending">성적 없음 {preview.empty_students}명</Badge>
            ) : null}
            <Button
              variant="text"
              size="sm"
              disabled={isBusy}
              onClick={resetAll}
              className="ml-auto"
            >
              파일 변경
            </Button>
          </div>

          {hasYearMismatch ? (
            <YearMismatchCheck checked={isMismatchConfirmed} onChange={setIsMismatchConfirmed}>
              파일에는 <strong>{fileYear}학년도</strong> 성적으로 적혀 있습니다. 이대로 반영하면{" "}
              <strong>{preview.year}학년도</strong> 점수로 저장됩니다.
            </YearMismatchCheck>
          ) : null}

          <div className="grid md:grid-cols-2 gap-gutter-md">
            <ImportItemSelect
              id="neis-grade-item"
              source={itemSource}
              value={selectedItem?.id ?? ""}
              onChange={handleItemChange}
            />
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="neis-grade-metric" className="font-label text-label-md text-on-surface">
                채점 기준
              </label>
              <select
                id="neis-grade-metric"
                value={metric}
                onChange={(e) => handleMetricChange(e.target.value as GradeMetric)}
                className="w-full min-w-0 min-h-11 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm"
              >
                {METRIC_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <span className="font-body text-body-sm text-on-surface-variant">
                {METRIC_OPTIONS.find((opt) => opt.value === metric)?.desc}
              </span>
            </div>
          </div>

          <fieldset className="flex flex-col gap-gutter-xs min-w-0">
            <legend className="font-label text-label-md text-on-surface mb-gutter-xs">
              반영할 과목 ({selectedSubjects.length}/{preview.subjects.length})
            </legend>
            {metric !== "SUBJECT_RAW" ? (
              <div className="flex items-center gap-gutter-xs">
                <Button
                  variant="text"
                  size="sm"
                  onClick={() => setSelectedSubjects(preview.subjects.map((s) => s.name))}
                >
                  모두 선택
                </Button>
                <Button variant="text" size="sm" onClick={() => setSelectedSubjects([])}>
                  모두 해제
                </Button>
              </div>
            ) : null}
            <div className="flex flex-wrap gap-gutter-xs rounded-md bg-surface-container-low p-gutter-sm">
              {preview.subjects.map((subject) => {
                const checked = selectedSubjects.includes(subject.name);
                return (
                  <label
                    key={subject.name}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-gutter-sm min-h-10 rounded-sm border font-label text-label-sm cursor-pointer transition-colors",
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
                    <span className="tabular-nums opacity-80">{subject.credits}단위</span>
                    {metric === "RANK_GRADE" && !subject.has_rank_grade ? (
                      <Badge tone="warning" size="sm">
                        석차등급 없음
                      </Badge>
                    ) : null}
                  </label>
                );
              })}
            </div>
          </fieldset>

          {isRawMetric ? (
            <label className="inline-flex items-center gap-gutter-sm min-h-10 font-body text-body-sm text-on-surface cursor-pointer">
              <input
                type="checkbox"
                checked={scaleToMax}
                onChange={(e) => setScaleToMax(e.target.checked)}
                className="rounded-xs border-outline-variant accent-primary"
              />
              <span>
                항목 만점에 맞춰 환산
                {maxScore !== null ? ` (100점 → ${maxScore}점)` : ""}
              </span>
            </label>
          ) : null}

          {metric === "ACHIEVEMENT" ? (
            <div className="rounded-md bg-surface-container-low p-gutter-sm flex flex-col gap-gutter-xs">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-md text-on-surface">성취도별 점수</span>
                <AggregationToggle
                  label="여러 과목의 점수를 합치는 방법"
                  value={achievementAgg}
                  onChange={setAchievementAgg}
                />
              </div>
              <div className="grid grid-cols-5 gap-gutter-xs">
                {ACHIEVEMENT_KEYS.map((key) => (
                  <label key={key} className="flex flex-col gap-0.5 min-w-0 font-label text-label-sm">
                    {key}
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={achievementInputs[key]}
                      onChange={(e) =>
                        setAchievementInputs((prev) => ({ ...prev, [key]: e.target.value }))
                      }
                      className="w-full min-h-10 px-gutter-xs rounded-sm border border-outline-variant/60 bg-surface-container-lowest tabular-nums"
                    />
                  </label>
                ))}
              </div>
            </div>
          ) : null}

          {metric === "RANK_GRADE" ? (
            <div className="rounded-md bg-surface-container-low p-gutter-sm flex flex-col gap-gutter-xs">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-md text-on-surface">석차등급별 점수</span>
                <AggregationToggle
                  label="여러 과목의 점수를 합치는 방법"
                  value={rankAgg}
                  onChange={setRankAgg}
                />
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-9 gap-gutter-xs">
                {RANK_KEYS.map((key) => (
                  <label key={key} className="flex flex-col gap-0.5 min-w-0 font-label text-label-sm">
                    {key}등급
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={rankInputs[key]}
                      onChange={(e) => setRankInputs((prev) => ({ ...prev, [key]: e.target.value }))}
                      className="w-full min-h-10 px-gutter-xs rounded-sm border border-outline-variant/60 bg-surface-container-lowest tabular-nums"
                    />
                  </label>
                ))}
              </div>
            </div>
          ) : null}

          {exceedsMax ? (
            <p className="font-body text-body-sm text-warning">
              항목 만점({maxScore}점)보다 큰 점수가 있습니다. 만점을 넘는 점수는 {maxScore}점으로
              계산합니다.
            </p>
          ) : null}

          <div className="shrink-0 rounded-md bg-surface-container-lowest border border-outline-variant/40 max-h-60 overflow-auto">
            <table className="w-full border-collapse text-left">
              <thead className="sticky top-0 bg-surface-container-low border-b border-outline-variant/40">
                <tr>
                  <th scope="col" className={headClass}>
                    번호
                  </th>
                  <th scope="col" className={headClass}>
                    이름
                  </th>
                  <th scope="col" className={cn(headClass, "text-right")}>
                    예상 점수
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30 tabular-nums">
                {previewScores.map(({ student, computed }) => (
                  <tr key={student.student_id}>
                    <td className={cn(cellClass, "font-body text-body-sm")}>{student.number}</td>
                    <td className={cn(cellClass, "font-body text-body-sm text-on-surface")}>
                      {student.name}
                    </td>
                    <td className={cn(cellClass, "font-title text-title-md text-right")}>
                      {!student.has_scores ? (
                        <span className="text-on-surface-variant">성적 없음</span>
                      ) : !selectedItem ? (
                        <span className="text-on-surface-variant">항목 선택 후 표시</span>
                      ) : computed === null ? (
                        <span className="text-on-surface-variant">제외</span>
                      ) : (
                        <span className="text-primary">{computed}점</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {preview.unmatched.length > 0 ? (
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">
                명단에서 찾지 못해 반영하지 않는 학생
              </span>
              <ImportErrorTable
                subject="학생"
                rows={preview.unmatched.map((u) => ({
                  name: `${u.grade}-${u.class_no} ${u.number}번 ${u.name}`,
                  reason: u.reason,
                }))}
              />
            </div>
          ) : null}

          {error ? <ErrorNotice>{error}</ErrorNotice> : null}

          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button
              variant="primary"
              size="md"
              pill
              disabled={
                isBusy ||
                !selectedItem ||
                selectedSubjects.length === 0 ||
                preview.matched_count === 0 ||
                (hasYearMismatch && !isMismatchConfirmed)
              }
              onClick={() => void handleConfirm()}
              className="gap-gutter-sm"
            >
              <Icon name="check_circle" className="text-[18px]" />
              {isBusy ? "반영하는 중..." : `${preview.year}학년도 점수로 반영`}
            </Button>
          </DialogFooter>
        </div>
      )}
    </DialogFrame>
  );
}

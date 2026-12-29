"use client";

import { useState } from "react";
import { formatAnalysisSourceLabel } from "@/components/ai/chat-panel";
import { ErrorNotice } from "@/components/ui/error-notice";
import { MarkdownDoc } from "@/components/legal/markdown-doc";
import { PageTitle } from "@/components/shell/page-layout";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyCard, ListCard } from "@/components/ui/list-card";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { EmptyRow } from "@/components/ui/table-rows";
import { aiApi, ApiError, useAcademicYear } from "@/lib/api";
import type {
  AnalysisMeta,
  AnomalyAuditResult,
  AnomalyFlag,
  SummaryReportResult,
} from "@/lib/api/endpoints/ai";
import { cn } from "@/lib/cn";

const cellClass = "px-gutter-md py-gutter-sm whitespace-nowrap";
const fieldClass =
  "min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm tabular-nums focus:outline-hidden focus:ring-2 focus:ring-primary/40";
const labelClass = "flex flex-col gap-1 font-label text-label-sm text-on-surface-variant";

function confidenceTone(confidence: number): BadgeTone {
  if (confidence >= 0.9) return "error";
  if (confidence >= 0.7) return "warning";
  return "info";
}

function SourceBadge({ meta }: { meta: AnalysisMeta }) {
  const { label, tone } = formatAnalysisSourceLabel(meta.analysis_source, meta.fallback_used);
  return (
    <Badge tone={tone} size="sm">
      {label}
    </Badge>
  );
}

function SummaryReport() {
  const { year } = useAcademicYear();
  const [grade, setGrade] = useState("");
  const [report, setReport] = useState<SummaryReportResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function createReport() {
    setIsLoading(true);
    setError(null);
    try {
      setReport(await aiApi.adminSummaryReport({ year, grade: grade ? Number(grade) : null }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "요약 리포트를 만들지 못했습니다.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <>
      <Card className="gap-gutter-md">
        <CardHeader title="학년도 요약 리포트" />
        <p className="font-body text-body-md text-on-surface-variant">
          {year}학년도 인증 현황을 AI가 글로 요약합니다. AI가 쓴 글이므로 숫자는 원본 화면에서 한 번
          더 확인해 주세요.
        </p>
        <div className="flex flex-wrap items-end gap-gutter-sm">
          <label className={labelClass}>
            학년
            <select
              value={grade}
              onChange={(event) => setGrade(event.target.value)}
              className={fieldClass}
            >
              <option value="">전체 학년</option>
              <option value="1">1학년</option>
              <option value="2">2학년</option>
              <option value="3">3학년</option>
            </select>
          </label>
          <Button
            variant="primary"
            size="compact"
            disabled={isLoading}
            onClick={() => void createReport()}
          >
            {isLoading ? "리포트를 만드는 중..." : report ? "다시 만들기" : "리포트 만들기"}
          </Button>
        </div>
      </Card>
      {error ? <ErrorNotice onRetry={() => void createReport()}>{error}</ErrorNotice> : null}
      {report ? (
        <Card aria-label="만든 리포트" className="gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <h2 className="font-title text-title-lg text-on-surface tabular-nums">
              {report.year}학년도 {report.grade ? `${report.grade}학년` : "전체 학년"}
            </h2>
            <SourceBadge meta={report} />
          </div>
          <MarkdownDoc markdown={report.report_markdown} compact />
        </Card>
      ) : null}
    </>
  );
}

function AnomalyAudit() {
  const { year } = useAcademicYear();
  const [minPercent, setMinPercent] = useState("80");
  const [limit, setLimit] = useState("50");
  const [audit, setAudit] = useState<AnomalyAuditResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runAudit() {
    setIsLoading(true);
    setError(null);
    try {
      setAudit(
        await aiApi.adminAuditAnomalies({
          year,
          threshold: Number(minPercent) / 100,
          limit: Number(limit),
        }),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "이상 기록을 찾지 못했습니다.");
    } finally {
      setIsLoading(false);
    }
  }

  const emptyMessage = "의심되는 기록이 없습니다. 의심 정도를 낮추면 더 넓게 찾습니다.";
  const titleOf = (flag: AnomalyFlag) =>
    `${flag.student_name}${flag.item_name ? ` · ${flag.item_name}` : ""}`;

  return (
    <>
      <Card className="gap-gutter-md">
        <CardHeader title="이상 기록 찾기" />
        <p className="font-body text-body-md text-on-surface-variant">
          {year}학년도 실적과 심사 기록에서 평소와 다른 점을 AI가 찾습니다. 결과는 참고용이니
          해당 기록을 직접 확인해 주세요.
        </p>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void runAudit();
          }}
          className="flex flex-wrap items-end gap-gutter-sm"
        >
          <label className={labelClass}>
            의심 정도 (0~100%)
            <span className="flex items-center gap-gutter-xs font-body text-body-sm text-on-surface">
              <input
                type="number"
                min={0}
                max={100}
                step={5}
                required
                value={minPercent}
                onChange={(event) => setMinPercent(event.target.value)}
                className={cn(fieldClass, "w-20")}
              />
              % 이상
            </span>
          </label>
          <label className={labelClass}>
            최대 개수 (1~200건)
            <span className="flex items-center gap-gutter-xs font-body text-body-sm text-on-surface">
              <input
                type="number"
                min={1}
                max={200}
                step={1}
                required
                value={limit}
                onChange={(event) => setLimit(event.target.value)}
                className={cn(fieldClass, "w-20")}
              />
              건까지
            </span>
          </label>
          <Button variant="primary" size="compact" type="submit" disabled={isLoading}>
            {isLoading ? "찾는 중..." : audit ? "다시 찾기" : "이상 기록 찾기"}
          </Button>
        </form>
      </Card>

      {error ? <ErrorNotice onRetry={() => void runAudit()}>{error}</ErrorNotice> : null}

      {audit ? (
        <section aria-label="찾은 이상 기록" className="flex flex-col gap-gutter-sm">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <h2 className="font-title text-title-lg text-on-surface tabular-nums">
              {audit.year}학년도 의심 기록 {audit.anomaly_count}건
            </h2>
            <SourceBadge meta={audit} />
          </div>
          {audit.anomaly_count > audit.anomalies.length ? (
            <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
              {audit.anomaly_count}건 가운데 {audit.anomalies.length}건만 보입니다. 더 보려면 최대
              개수를 늘려 다시 찾으세요.
            </p>
          ) : null}
          {audit.audit_analysis ? (
            <Card>
              <MarkdownDoc markdown={audit.audit_analysis} compact />
            </Card>
          ) : null}

          <div className="flex flex-col gap-gutter-sm lg:hidden">
            {audit.anomalies.length === 0 ? (
              <EmptyCard>{emptyMessage}</EmptyCard>
            ) : (
              audit.anomalies.map((flag, idx) => (
                <ListCard
                  key={`${flag.type}-${flag.submission_id ?? idx}`}
                  dense
                  title={titleOf(flag)}
                  caption={
                    <span className="flex flex-col whitespace-normal">
                      <span>{flag.reason}</span>
                      {flag.reviewer_name ? <span>심사 {flag.reviewer_name}</span> : null}
                    </span>
                  }
                  trailing={
                    <Badge tone={confidenceTone(flag.confidence)} size="sm">
                      의심 {Math.round(flag.confidence * 100)}%
                    </Badge>
                  }
                />
              ))
            )}
          </div>
          <div className="bg-surface-container-lowest rounded-lg overflow-x-auto max-lg:hidden">
            <table className="w-full border-collapse text-left">
              <thead className="bg-surface-container-low/50 border-b border-outline-variant/40 font-label text-label-md text-on-surface-variant">
                <tr>
                  <th scope="col" className={cellClass}>
                    학생 · 항목
                  </th>
                  <th scope="col" className={cellClass}>
                    이유
                  </th>
                  <th scope="col" className={cellClass}>
                    심사한 교사
                  </th>
                  <th scope="col" className={cn(cellClass, "text-right")}>
                    의심 정도
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30">
                {audit.anomalies.length === 0 ? (
                  <EmptyRow colSpan={4}>{emptyMessage}</EmptyRow>
                ) : (
                  audit.anomalies.map((flag, idx) => (
                    <tr key={`${flag.type}-${flag.submission_id ?? idx}`}>
                      <td className={cn(cellClass, "font-title text-title-md text-on-surface")}>
                        {titleOf(flag)}
                      </td>
                      <td className="px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface">
                        {flag.reason}
                      </td>
                      <td className={cn(cellClass, "font-body text-body-sm")}>
                        {flag.reviewer_name ?? "—"}
                      </td>
                      <td className={cn(cellClass, "text-right tabular-nums")}>
                        <Badge tone={confidenceTone(flag.confidence)}>
                          {Math.round(flag.confidence * 100)}%
                        </Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </>
  );
}

const tabs = [
  { label: "학년도 요약 리포트", Panel: SummaryReport },
  { label: "이상 기록 찾기", Panel: AnomalyAudit },
];

export function AiAnalysis() {
  const [selected, setSelected] = useState(0);

  return (
    <>
      <div className="flex flex-wrap items-center gap-gutter-sm lg:gap-gutter-md">
        <PageTitle>AI 분석</PageTitle>
        <SegmentedTabs
          label="AI 분석 보기"
          size="lg"
          mobile="chips-primary"
          items={tabs.map(({ label }) => ({ label }))}
          onChange={setSelected}
        />
      </div>
      {/* 탭을 오가도 만든 결과가 사라지지 않도록 감추기만 한다 */}
      {tabs.map(({ label, Panel }, index) => (
        <div
          key={label}
          role="tabpanel"
          aria-label={label}
          hidden={index !== selected}
          className="flex flex-col gap-gutter-md"
        >
          <Panel />
        </div>
      ))}
    </>
  );
}

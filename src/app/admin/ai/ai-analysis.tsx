"use client";

import { useCallback, useRef, useState } from "react";
import { formatAnalysisSourceLabel } from "@/components/ai/chat-panel";
import { MarkdownDoc } from "@/components/legal/markdown-doc";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageTitle } from "@/components/shell/page-layout";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { ListCard } from "@/components/ui/list-card";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import {
  aiApi,
  ApiError,
  useAcademicYear,
} from "@/lib/api";
import type { AnomalyAuditResult, SummaryReportResult } from "@/lib/api/endpoints/ai";
import { cn } from "@/lib/cn";

const cellClass = "px-gutter-md py-gutter-sm whitespace-nowrap";

function confidenceTone(confidence: number): BadgeTone {
  if (confidence >= 0.9) return "error";
  if (confidence >= 0.7) return "warning";
  return "info";
}

export function AiAnalysis() {
  const { year: activeYear, years } = useAcademicYear();
  const reportRef = useRef<HTMLElement>(null);
  const anomalyRef = useRef<HTMLElement>(null);

  const [selectedYear, setSelectedYear] = useState<number>(activeYear);
  const [grade, setGrade] = useState<number | "">("");
  const [threshold, setThreshold] = useState<number>(0.8);
  const [limit, setLimit] = useState<number>(50);

  const [report, setReport] = useState<SummaryReportResult | null>(null);
  const [audit, setAudit] = useState<AnomalyAuditResult | null>(null);
  const [isLoadingReport, setIsLoadingReport] = useState(false);
  const [isLoadingAudit, setIsLoadingAudit] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const yearOptions = years.includes(selectedYear) ? years : [selectedYear, ...years];

  function showSection(index: number) {
    const section = index === 0 ? reportRef.current : anomalyRef.current;
    section?.scrollIntoView({ block: "start" });
  }

  const runSummaryReport = useCallback(async () => {
    setIsLoadingReport(true);
    setError(null);
    try {
      const res = await aiApi.adminSummaryReport({
        year: selectedYear,
        grade: grade === "" ? null : grade,
      });
      setReport(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "요약 리포트 생성에 실패했습니다.");
    } finally {
      setIsLoadingReport(false);
    }
  }, [grade, selectedYear]);

  const runAnomalyAudit = useCallback(async () => {
    setIsLoadingAudit(true);
    setError(null);
    try {
      const res = await aiApi.adminAuditAnomalies({
        year: selectedYear,
        threshold,
        limit,
      });
      setAudit(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "이상치 감사 실행에 실패했습니다.");
    } finally {
      setIsLoadingAudit(false);
    }
  }, [limit, selectedYear, threshold]);

  return (
    <>
      <div className="flex flex-col gap-gutter-sm">
        <Breadcrumb items={["관리자", "AI 분석"]} />
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm lg:gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <PageTitle>AI 분석</PageTitle>
            <SegmentedTabs
              label="AI 분석 보기"
              size="lg"
              mobile="chips-primary"
              items={[{ label: "학년도 요약 리포트" }, { label: "이상치 감사" }]}
              onChange={showSection}
            />
          </div>
          <div className="flex flex-wrap items-center gap-gutter-xs">
            <select
              aria-label="학년도"
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm tabular-nums"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}학년도
                </option>
              ))}
            </select>
            <select
              aria-label="학년"
              value={grade}
              onChange={(e) => setGrade(e.target.value ? Number(e.target.value) : "")}
              className="min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm"
            >
              <option value="">전체 학년</option>
              <option value={1}>1학년</option>
              <option value={2}>2학년</option>
              <option value={3}>3학년</option>
            </select>
          </div>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-md bg-error-container px-gutter-md py-gutter-sm text-error font-body text-body-sm"
        >
          {error}
        </div>
      ) : null}

      <Card
        ref={reportRef}
        aria-label="학년도 요약 리포트"
        className="gap-gutter-sm lg:gap-gutter-md scroll-mt-[88px]"
      >
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-xs lg:gap-gutter-sm min-w-0">
            <div className="w-8 h-8 rounded-md bg-serenity-soft text-on-serenity-soft flex items-center justify-center shrink-0">
              <Icon name="smart_toy" className="text-[18px]" />
            </div>
            <h2 className="font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface truncate">
              학년도 요약 리포트
            </h2>
            {report ? (
              (() => {
                const badge = formatAnalysisSourceLabel(
                  report.analysis_source,
                  report.fallback_used,
                );
                return (
                  <Badge tone={badge.tone} size="sm">
                    {badge.label}
                  </Badge>
                );
              })()
            ) : null}
          </div>
          <Button
            variant="primary"
            size="compact"
            disabled={isLoadingReport}
            onClick={() => void runSummaryReport()}
          >
            {isLoadingReport ? "생성 중..." : "리포트 생성"}
          </Button>
        </div>

        {report ? (
          <div className="rounded-md bg-surface-container-low p-gutter-md lg:p-gutter-lg border border-outline-variant/30">
            <MarkdownDoc markdown={report.report_markdown} compact />
          </div>
        ) : (
          <p className="font-body text-body-sm text-on-surface-variant">
            상단에서 학년도·학년을 고른 뒤 &lsquo;리포트 생성&rsquo;을 누르면 AI 분석 리포트가
            생성됩니다.
          </p>
        )}
      </Card>

      <section
        ref={anomalyRef}
        aria-label="이상치 감사 목록"
        className="flex flex-col gap-gutter-sm scroll-mt-[88px]"
      >
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <h2 className="font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface">
              이상치 감사
            </h2>
            {audit ? (
              <>
                <Badge tone={audit.risk_score >= 0.7 ? "error" : "warning"} className="tabular-nums">
                  위험도 {audit.risk_score.toFixed(2)}
                </Badge>
                <Badge tone="pending" className="tabular-nums">
                  탐지 {audit.anomaly_count}건
                </Badge>
                {(() => {
                  const badge = formatAnalysisSourceLabel(
                    audit.analysis_source,
                    audit.fallback_used,
                  );
                  return (
                    <Badge tone={badge.tone} size="sm">
                      {badge.label}
                    </Badge>
                  );
                })()}
              </>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-gutter-xs">
            <label className="inline-flex items-center gap-1 font-label text-label-sm">
              임계값
              <input
                type="number"
                min={0}
                max={1}
                step={0.05}
                value={threshold}
                onChange={(e) => setThreshold(Math.max(0, Math.min(1, Number(e.target.value) || 0)))}
                className="w-20 min-h-9 px-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest tabular-nums"
              />
            </label>
            <label className="inline-flex items-center gap-1 font-label text-label-sm">
              최대 건수
              <input
                type="number"
                min={1}
                max={200}
                value={limit}
                onChange={(e) => setLimit(Math.max(1, Math.min(200, Number(e.target.value) || 50)))}
                className="w-20 min-h-9 px-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest tabular-nums"
              />
            </label>
            <Button
              variant="secondary"
              size="compact"
              disabled={isLoadingAudit}
              onClick={() => void runAnomalyAudit()}
            >
              {isLoadingAudit ? "감사 중..." : "이상치 감사 실행"}
            </Button>
          </div>
        </div>

        {audit?.audit_analysis ? (
          <Card className="bg-surface-container-low">
            <MarkdownDoc markdown={audit.audit_analysis} compact />
          </Card>
        ) : null}

        {!audit ? (
          <Card>
            <p className="font-body text-body-sm text-on-surface-variant">
              임계값과 조회 건수를 지정한 뒤 &lsquo;이상치 감사 실행&rsquo;을 눌러 주세요.
            </p>
          </Card>
        ) : (
          <>
            <div className="flex flex-col gap-gutter-sm lg:hidden">
              {audit.anomalies.length === 0 ? (
                <Card>탐지된 이상 징후가 없습니다.</Card>
              ) : (
                audit.anomalies.map((flag, idx) => (
                  <ListCard
                    key={`${flag.type}-${flag.submission_id ?? idx}`}
                    dense
                    title={`${flag.student_name}${flag.item_name ? ` · ${flag.item_name}` : ""}`}
                    caption={`${flag.type} · ${flag.reason}`}
                    trailing={
                      <Badge tone={confidenceTone(flag.confidence)} size="sm">
                        {Math.round(flag.confidence * 100)}%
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
                      유형
                    </th>
                    <th scope="col" className={cellClass}>
                      사유
                    </th>
                    <th scope="col" className={cellClass}>
                      심사자
                    </th>
                    <th scope="col" className={cn(cellClass, "text-right")}>
                      신뢰도
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/30">
                  {audit.anomalies.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-gutter-md py-gutter-lg text-center text-on-surface-variant">
                        탐지된 이상 징후가 없습니다.
                      </td>
                    </tr>
                  ) : (
                    audit.anomalies.map((flag, idx) => (
                      <tr key={`${flag.type}-${flag.submission_id ?? idx}`}>
                        <td className={cn(cellClass, "font-title text-title-md text-on-surface")}>
                          {flag.student_name}
                          {flag.item_name ? ` · ${flag.item_name}` : ""}
                        </td>
                        <td className={cellClass}>{flag.type}</td>
                        <td className="px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface">
                          {flag.reason}
                        </td>
                        <td className={cellClass}>{flag.reviewer_name ?? "—"}</td>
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
          </>
        )}
      </section>
    </>
  );
}

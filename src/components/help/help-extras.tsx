"use client";

import { useState } from "react";
import { mapCriteriaAreas, summarizeRuleConfig, toScoringTypeLabel } from "@/app/admin/criteria/areas";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { ErrorNotice } from "@/components/ui/error-notice";
import { Icon } from "@/components/ui/icon";
import { criteriaApi, useAcademicYear, useAuth } from "@/lib/api";
import { apiGet } from "@/lib/api/client";
import { formatKstDate } from "@/lib/certification";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";
import { screenLabel, type Role } from "@/lib/roles";

type BugReportItem = {
  id: number;
  created_at: string;
  reporter_id: string | null;
  reporter_role: string | null;
  title: string;
  description: string;
  page_path: string | null;
};

const GRADES = [1, 2, 3] as const;

export function HelpExtras({ role }: { role: Role }) {
  const { open } = useDialog();
  const { year } = useAcademicYear();
  const { user } = useAuth();
  const [pickedGrade, setPickedGrade] = useState<1 | 2 | 3 | null>(null);
  /** 고르기 전에는 자기 학년의 기준을 보인다. */
  const grade = pickedGrade ?? GRADES.find((value) => value === user?.grade) ?? 1;

  const tree = useKeyedLoad(`help-criteria:${year}:${grade}`, async () => {
    const res = await criteriaApi.getTree({ year, grade });
    return mapCriteriaAreas(res.areas as Array<Record<string, unknown>>);
  });

  const bugReports = useKeyedLoad(
    role === "admin" ? "admin-bug-reports" : "skip-bug-reports",
    async () => (role === "admin" ? apiGet<BugReportItem[]>("/admin/bug-reports") : []),
  );

  return (
    <>
      <Card aria-label="학년별 평가기준" className="gap-gutter-md">
        <CardHeader title={`${year}학년도 학년별 평가기준`}>
          <div role="group" aria-label="학년" className="flex items-center gap-1">
            {GRADES.map((g) => (
              <Button
                key={g}
                variant={grade === g ? "primary" : "secondary"}
                size="compact"
                aria-pressed={grade === g}
                onClick={() => setPickedGrade(g)}
              >
                {g}학년
              </Button>
            ))}
          </div>
        </CardHeader>
        {tree.error ? <ErrorNotice onRetry={tree.reload}>{tree.error}</ErrorNotice> : null}
        {tree.isLoading ? (
          <p className="font-body text-body-sm text-on-surface-variant">불러오는 중...</p>
        ) : tree.data && tree.data.length > 0 ? (
          <div className="flex flex-col gap-gutter-md">
            {tree.data.map((area) => (
              <section key={area.area_id} className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-gutter-sm border-b border-outline-variant/40 pb-1">
                  <h3 className="font-title text-title-md text-on-surface">{area.name}</h3>
                  <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                    상한 {area.max_score}점 · 비율 {area.ratio}%
                  </span>
                </div>
                {area.items.length === 0 ? (
                  <p className="font-body text-body-sm text-on-surface-variant">
                    등록된 세부 항목이 없습니다.
                  </p>
                ) : (
                  <ul className="divide-y divide-outline-variant/20 font-body text-body-sm">
                    {area.items.map((item) => (
                      <li
                        key={item.item_id}
                        className="py-1.5 flex flex-wrap items-center justify-between gap-gutter-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-title text-title-sm text-on-surface">
                            {item.name}
                          </span>
                          <span className="ml-2 text-on-surface-variant">
                            {toScoringTypeLabel(item.scoring_type)} ·{" "}
                            {summarizeRuleConfig(item.scoring_type, item.rule_config)}
                          </span>
                        </div>
                        <Badge tone="neutral" size="sm" className="tabular-nums">
                          {item.max_score}점
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        ) : (
          <p className="font-body text-body-sm text-on-surface-variant">
            {grade}학년 평가기준이 아직 등록되지 않았습니다.
          </p>
        )}
      </Card>

      <Card aria-label="버그 신고" className="gap-gutter-sm">
        <CardHeader title="버그 · 오류 신고">
          <Button
            variant="secondary"
            size="compact"
            onClick={() =>
              open("bug-report", {
                data: {
                  onSubmitted: () => {
                    if (role === "admin") bugReports.reload();
                  },
                },
              })
            }
            className="gap-gutter-xs"
          >
            <Icon name="bug_report" className="text-[16px]" />
            버그 신고하기
          </Button>
        </CardHeader>
        <p className="font-body text-body-md text-on-surface-variant">
          오류나 불편한 점을 발견하면 언제든 신고해 주세요. 담당자가 확인 후 조치합니다.
        </p>
        {role === "admin" && bugReports.error ? (
          <ErrorNotice onRetry={bugReports.reload}>
            접수된 신고를 불러오지 못했습니다. {bugReports.error}
          </ErrorNotice>
        ) : null}
        {role === "admin" && bugReports.data && bugReports.data.length > 0 ? (
          <ul className="divide-y divide-outline-variant/30 pt-gutter-xs font-body text-body-sm">
            {bugReports.data.map((item) => (
              <li key={item.id} className="py-2 flex flex-col gap-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-title text-title-sm text-on-surface">{item.title}</span>
                  <span className="text-label-sm text-on-surface-variant tabular-nums">
                    {item.reporter_id ?? "익명"} ({item.reporter_role ?? "-"}) ·{" "}
                    {formatKstDate(item.created_at)}
                  </span>
                </div>
                {item.page_path ? (
                  <p className="text-label-md text-on-surface-variant">
                    화면: {screenLabel(item.page_path)}
                  </p>
                ) : null}
                <p className="text-on-surface-variant whitespace-pre-wrap">{item.description}</p>
              </li>
            ))}
          </ul>
        ) : null}
      </Card>
    </>
  );
}

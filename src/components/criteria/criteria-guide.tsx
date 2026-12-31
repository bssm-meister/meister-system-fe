"use client";

import { useState } from "react";
import { PageMain, PageTitle } from "@/components/shell/page-layout";
import { Button } from "@/components/ui/button";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { useAcademicYear, useAuth } from "@/lib/api";
import { useUrlTab } from "@/lib/hooks/use-url-tab";
import { AreaCriteria } from "./area-criteria";
import { CriteriaPdfView } from "./criteria-pdf-view";
import { RuleGuide } from "./rule-guide";

const GRADES = [1, 2, 3] as const;

const tabs = [
  { value: "areas", label: "영역별 기준" },
  { value: "rules", label: "생활규정" },
  { value: "pdf", label: "PDF 원본" },
] as const;
const tabValues = tabs.map(({ value }) => value);

/** 학생과 교사가 읽는 인증 기준. 고치는 화면은 관리자의 `/admin/criteria`이다. */
export function CriteriaGuide() {
  const { year } = useAcademicYear();
  const { user } = useAuth();
  const [tab, setTab] = useUrlTab(tabValues);
  const [pickedGrade, setPickedGrade] = useState<number | null>(null);
  /** 고르기 전에는 자기 학년의 기준을 보인다. */
  const grade = pickedGrade ?? GRADES.find((value) => value === user?.grade) ?? 1;
  const view = tabs[tab].value;

  return (
    <PageMain>
      <PageTitle>인증 기준</PageTitle>
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <SegmentedTabs
          label="기준 종류"
          size="lg"
          mobile="fill"
          items={tabs.map(({ label }) => ({ label }))}
          selectedIndex={tab}
          onChange={setTab}
        />
        {/* 생활규정은 학년마다 다르지 않다. */}
        {view === "rules" ? null : (
          <div role="group" aria-label="학년" className="flex gap-gutter-xs max-lg:w-full">
            {GRADES.map((value) => (
              <Button
                key={value}
                variant={value === grade ? "primary" : "secondary"}
                size="compact"
                aria-pressed={value === grade}
                onClick={() => setPickedGrade(value)}
                className="max-lg:flex-1"
              >
                {value}학년
              </Button>
            ))}
          </div>
        )}
      </div>
      {view === "areas" ? (
        <AreaCriteria year={year} grade={grade} onOpenPdf={() => setTab(tabValues.indexOf("pdf"))} />
      ) : null}
      {view === "rules" ? <RuleGuide year={year} /> : null}
      {view === "pdf" ? <CriteriaPdfView year={year} grade={grade} /> : null}
    </PageMain>
  );
}

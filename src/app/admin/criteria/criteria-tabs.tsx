"use client";

import { useState } from "react";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { PageTitle } from "@/components/shell/page-layout";
import { Button } from "@/components/ui/button";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { useAcademicYear } from "@/lib/api";
import { CriteriaWorkspace } from "./criteria-workspace";
import { RuleList } from "./rule-list";

export function CriteriaTabs() {
  const { open } = useDialog();
  const { setYear } = useAcademicYear();
  const [tab, setTab] = useState(0);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm lg:gap-gutter-md">
        <div className="contents lg:flex lg:flex-wrap lg:items-center lg:gap-gutter-md">
          <PageTitle>인증 기준</PageTitle>
          <div className="max-lg:order-last max-lg:w-full">
            <SegmentedTabs
              label="인증 기준 분류"
              size="md"
              mobile="chips"
              items={[{ label: "영역·세부 항목" }, { label: "생활규정" }]}
              onChange={setTab}
            />
          </div>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <Button variant="secondary" size="compact" dialog="volunteer-criteria" smallOnMobile>
            봉사시간 기준
          </Button>
          <Button
            variant="secondary"
            size="compact"
            onClick={() => open("year-create", { data: { onSaved: setYear } })}
            smallOnMobile
          >
            학년도 만들기·복제
          </Button>
        </div>
      </div>
      {tab === 0 ? <CriteriaWorkspace /> : <RuleList />}
    </>
  );
}

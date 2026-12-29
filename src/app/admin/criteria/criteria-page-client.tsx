"use client";

import { useState } from "react";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageTitle } from "@/components/shell/page-layout";
import { Button } from "@/components/ui/button";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { CriteriaWorkspace } from "./criteria-workspace";
import { RulesSection } from "./rules-section";

export function CriteriaPageClient() {
  const [section, setSection] = useState<"criteria" | "rules">("criteria");

  return (
    <>
      <div className="flex flex-col gap-gutter-sm">
        <Breadcrumb items={["관리자", "인증 기준"]} />
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm lg:gap-gutter-md">
          <div className="contents lg:flex lg:flex-wrap lg:items-center lg:gap-gutter-md">
            <PageTitle>인증 기준</PageTitle>
            <div className="max-lg:order-last max-lg:w-full">
              <SegmentedTabs
                label="인증 기준 분류"
                size="md"
                mobile="chips"
                items={[
                  { label: "영역·세부 항목" },
                  { label: "등급 급간", dialog: "grade-bands" },
                  { label: "봉사시간 기준", dialog: "volunteer-criteria" },
                  { label: "생활규정·벌점 알림" },
                ]}
                onChange={(index) => {
                  if (index === 3) {
                    setSection("rules");
                  } else if (index === 0) {
                    setSection("criteria");
                  }
                }}
              />
            </div>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <Button variant="secondary" size="compact" dialog="year-create" smallOnMobile>
              학년도 생성 · 복제
            </Button>
          </div>
        </div>
      </div>
      {section === "rules" ? <RulesSection /> : <CriteriaWorkspace />}
    </>
  );
}

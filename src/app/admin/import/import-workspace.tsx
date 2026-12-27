"use client";

import { useState } from "react";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageTitle } from "@/components/shell/page-layout";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { cn } from "@/lib/cn";
import { ExcelSections, type SessionBatchEntry } from "./excel-sections";
import { NeisSection } from "./neis-section";

export function ImportWorkspace() {
  const [tab, setTab] = useState(0);
  const [sessionTasks, setSessionTasks] = useState<SessionBatchEntry[]>([]);

  function trackTask(entry: SessionBatchEntry) {
    setSessionTasks((prev) => [entry, ...prev].slice(0, 10));
  }

  return (
    <>
      <div className="flex flex-col gap-gutter-sm">
        <Breadcrumb items={["관리자", "NEIS·일괄 등록"]} />
        <div className="flex flex-wrap items-center gap-gutter-sm lg:gap-gutter-md">
          <PageTitle>NEIS·일괄 등록</PageTitle>
          <SegmentedTabs
            label="등록 방식"
            size="lg"
            mobile="chips"
            items={[
              { label: "NEIS 연동" },
              { label: "학생·교사·실적 Excel" },
              { label: "봉사시간 Excel", dialog: "volunteer-import" },
            ]}
            onChange={setTab}
          />
        </div>
      </div>
      {tab === 0 ? <NeisSection onTaskCreated={trackTask} /> : null}
      <div className={cn("grid lg:grid-cols-3 gap-gutter-md", tab === 0 && "max-lg:hidden")}>
        <ExcelSections sessionTasks={sessionTasks} />
      </div>
    </>
  );
}

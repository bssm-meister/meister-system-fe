"use client";

import { useState } from "react";
import NeisGradeImportDialog from "@/components/dialogs/neis-grade-import-dialog";
import SubmissionExcelImportDialog from "@/components/dialogs/submission-excel-import-dialog";
import { PageTitle } from "@/components/shell/page-layout";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { downloadXlsx } from "@/lib/xlsx";

type GradeImportKind = "grade" | "submission";

const gradeImports: Array<{
  id: GradeImportKind;
  title: string;
  icon: string;
  description: string;
  file: string;
}> = [
  {
    id: "grade",
    title: "성적 종합일람표",
    icon: "grading",
    description: "과목과 채점 기준을 골라 학생 점수로 반영합니다.",
    file: "나이스 학기말 성적 종합일람표",
  },
  {
    id: "submission",
    title: "실적 점수",
    icon: "upload_file",
    description: "평가 항목 하나를 골라 학생별 점수를 등록합니다.",
    file: "‘양식 받기’의 실적 점수 양식을 채운 파일",
  },
];

export function GradesWorkspace() {
  const [openImport, setOpenImport] = useState<GradeImportKind | null>(null);

  return (
    <>
      <PageTitle>성적</PageTitle>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-md items-start">
        <Card aria-label="성적 · 실적 등록" className="lg:col-span-2 min-w-0 gap-gutter-md">
          <CardHeader title="성적 · 실적 등록" />
          <div className="grid sm:grid-cols-2 gap-gutter-sm">
            {gradeImports.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-haspopup="dialog"
                onClick={() => setOpenImport(item.id)}
                className="group min-w-0 text-left rounded-md border border-outline-variant/60 bg-surface-container-lowest hover:border-primary hover:bg-primary-soft/40 p-gutter-md flex items-start gap-gutter-sm transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Icon name={item.icon} className="text-[20px] text-primary shrink-0 mt-0.5" />
                <span className="flex-1 min-w-0 flex flex-col gap-gutter-xs">
                  <span className="font-title text-title-md text-on-surface">{item.title}</span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    {item.description}
                  </span>
                  <span className="font-body text-body-sm text-on-surface">
                    필요한 파일: {item.file} (.xlsx)
                  </span>
                </span>
                <Icon
                  name="chevron_right"
                  className="text-[20px] text-on-surface-variant group-hover:text-primary shrink-0 mt-0.5"
                />
              </button>
            ))}
          </div>
        </Card>

        <Card aria-label="양식 받기" className="min-w-0 gap-gutter-md">
          <CardHeader title="양식 받기" />
          <ul className="divide-y divide-outline-variant/30">
            <li className="py-gutter-xs flex items-center justify-between gap-gutter-sm">
              <div className="flex flex-col min-w-0">
                <span className="font-body text-body-md text-on-surface">실적 점수 양식</span>
                <span className="font-body text-body-sm text-on-surface-variant">
                  학번(4자리, 예: 1101) · 점수
                </span>
              </div>
              <Button
                variant="text"
                size="compact"
                aria-label="받기, 실적 점수 양식"
                className="shrink-0"
                onClick={() =>
                  downloadXlsx(
                    "submission_template.xlsx",
                    [
                      ["학번", "점수"],
                      ["1101", 10],
                    ],
                    "실적점수",
                  )
                }
              >
                받기
              </Button>
            </li>
          </ul>
          <p className="font-body text-body-sm text-on-surface-variant">
            양식은 엑셀 파일입니다. 첫 줄은 그대로 두고 둘째 줄부터 채워 저장한 뒤 그대로 올리세요.
          </p>
        </Card>
      </div>

      {openImport === "grade" ? (
        <NeisGradeImportDialog onClose={() => setOpenImport(null)} />
      ) : null}
      {openImport === "submission" ? (
        <SubmissionExcelImportDialog onClose={() => setOpenImport(null)} />
      ) : null}
    </>
  );
}

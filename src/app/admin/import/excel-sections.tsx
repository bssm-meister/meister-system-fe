"use client";

import { useState } from "react";
import SubmissionExcelImportDialog from "@/components/dialogs/submission-excel-import-dialog";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { adminApi, ApiError, useAcademicYear } from "@/lib/api";

export type SessionBatchEntry = {
  taskId: string;
  label: string;
  kind: string;
  unit: string;
};

type ImportSummary = {
  kind: string;
  total_rows: number;
  created_count: number;
  failed_count: number;
  academic_records_created?: number;
};

const templates: Array<{ name: string; file: string; headers: string; fields?: string }> = [
  {
    name: "학생 명단 양식",
    file: "student_template.csv",
    headers: "id,name,email,student_uid,grade,class_no,number,department,admission_year",
    fields: "아이디·이름·이메일·학생고유키·학년·반·번호",
  },
  {
    name: "교사 명단 양식",
    file: "teacher_template.csv",
    headers: "id,name,email",
    fields: "아이디·이름·이메일",
  },
  {
    name: "실적 일괄 등록 양식 (SUB-13)",
    file: "submission_template.csv",
    headers: "student_id,score",
    fields: "student_id·score (.xlsx 변환 후 업로드)",
  },
];

function downloadCsvTemplate(filename: string, headers: string) {
  const blob = new Blob([`\uFEFF${headers}\n`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ExcelSections({ sessionTasks = [] }: { sessionTasks?: SessionBatchEntry[] }) {
  const { open } = useDialog();
  const { year: activeYear } = useAcademicYear();

  const [targetYear, setTargetYear] = useState<number>(activeYear);
  const [studentFile, setStudentFile] = useState<File | null>(null);
  const [teacherFile, setTeacherFile] = useState<File | null>(null);
  const [submissionModalOpen, setSubmissionModalOpen] = useState(false);

  const [lastResult, setLastResult] = useState<ImportSummary | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function uploadStudents() {
    if (!studentFile || isUploading) return;
    setIsUploading(true);
    setError(null);
    setLastResult(null);
    try {
      const res = (await adminApi.batchImportStudents(studentFile, targetYear)) as Record<
        string,
        unknown
      >;
      setLastResult({
        kind: "학생 명단",
        total_rows: Number(res.total_rows ?? 0),
        created_count: Number(res.created_count ?? 0),
        failed_count: Number(res.failed_count ?? 0),
        academic_records_created: Number(res.academic_records_created ?? 0),
      });
      setStudentFile(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "학생 명단 업로드에 실패했습니다.");
    } finally {
      setIsUploading(false);
    }
  }

  async function uploadTeachers() {
    if (!teacherFile || isUploading) return;
    setIsUploading(true);
    setError(null);
    setLastResult(null);
    try {
      const res = (await adminApi.batchImportTeachers(teacherFile)) as Record<string, unknown>;
      setLastResult({
        kind: "교사 명단",
        total_rows: Number(res.total_rows ?? 0),
        created_count: Number(res.created_count ?? 0),
        failed_count: Number(res.failed_count ?? 0),
      });
      setTeacherFile(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "교사 명단 업로드에 실패했습니다.");
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <>
      <Card aria-label="명단 Excel 일괄 등록" className="lg:col-span-2 gap-gutter-md">
        <CardHeader title="학생 · 교사 · 실적 Excel 일괄 등록" />

        {error ? (
          <div
            role="alert"
            className="rounded-md bg-error-container px-gutter-md py-gutter-sm text-error font-body text-body-sm"
          >
            {error}
          </div>
        ) : null}

        {lastResult ? (
          <div
            role="status"
            className="rounded-md bg-success-container/50 px-gutter-md py-gutter-sm flex flex-wrap items-center gap-gutter-xs font-body text-body-sm tabular-nums"
          >
            <strong>{lastResult.kind} 등록 완료:</strong>
            <Badge tone="pending">전체 {lastResult.total_rows}</Badge>
            <Badge tone="success">성공 {lastResult.created_count}</Badge>
            <Badge tone={lastResult.failed_count > 0 ? "error" : "pending"}>
              실패 {lastResult.failed_count}
            </Badge>
            {lastResult.academic_records_created !== undefined ? (
              <Badge tone="info">학적 생성 {lastResult.academic_records_created}</Badge>
            ) : null}
          </div>
        ) : null}

        <div className="grid md:grid-cols-2 gap-gutter-md">
          <div className="rounded-md bg-surface-container-low p-gutter-md flex flex-col gap-gutter-sm">
            <span className="font-title text-title-md text-on-surface">학생 명단 일괄 등록</span>
            <label className="flex flex-col gap-1 font-label text-label-sm">
              대상 학년도
              <input
                type="number"
                value={targetYear}
                onChange={(e) => setTargetYear(Number(e.target.value))}
                className="min-h-9 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest tabular-nums"
              />
            </label>
            <input
              type="file"
              accept=".xlsx"
              onChange={(e) => setStudentFile(e.target.files?.[0] ?? null)}
              className="font-body text-body-sm"
            />
            <Button
              variant="primary"
              size="compact"
              disabled={!studentFile || isUploading}
              onClick={() => void uploadStudents()}
            >
              학생 XLSX 업로드
            </Button>
          </div>

          <div className="rounded-md bg-surface-container-low p-gutter-md flex flex-col gap-gutter-sm">
            <span className="font-title text-title-md text-on-surface">교사 명단 일괄 등록</span>
            <span className="font-body text-body-sm text-on-surface-variant">
              최대 2MB .xlsx 파일 (열: id, name, email)
            </span>
            <input
              type="file"
              accept=".xlsx"
              onChange={(e) => setTeacherFile(e.target.files?.[0] ?? null)}
              className="font-body text-body-sm mt-auto"
            />
            <Button
              variant="primary"
              size="compact"
              disabled={!teacherFile || isUploading}
              onClick={() => void uploadTeachers()}
            >
              교사 XLSX 업로드
            </Button>
          </div>
        </div>

        <div className="pt-gutter-sm border-t border-outline-variant/40 flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between">
            <span className="font-title text-title-md text-on-surface">
              현재 세션 배치 작업
            </span>
            <span className="font-label text-label-sm text-on-surface-variant">
              목록 조회 API 미제공 (이 탭에서 실행한 작업 표시)
            </span>
          </div>
          {sessionTasks.length === 0 ? (
            <p className="font-body text-body-sm text-on-surface-variant">
              아직 이 세션에서 등록한 배치 작업이 없습니다.
            </p>
          ) : (
            <ul className="divide-y divide-outline-variant/30">
              {sessionTasks.map((entry) => (
                <li
                  key={entry.taskId}
                  className="py-gutter-xs flex items-center justify-between gap-gutter-sm"
                >
                  <div className="flex flex-col min-w-0">
                    <span className="font-label text-label-md text-on-surface truncate">
                      {entry.label}
                    </span>
                    <span className="font-mono text-mono-sm text-on-surface-variant">
                      {entry.kind} · {entry.taskId}
                    </span>
                  </div>
                  <Button
                    variant="tonal"
                    size="sm"
                    onClick={() =>
                      open("batch-progress", {
                        data: {
                          taskId: entry.taskId,
                          title: entry.label,
                          unit: entry.unit,
                        },
                      })
                    }
                  >
                    진행 보기
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>

      <Card aria-label="실적 업로드 및 양식" className="justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-sm">
          <CardHeader title="양식 받기 (헤더 CSV)" />
          <ul className="divide-y divide-outline-variant/30">
            {templates.map(({ name, file, headers, fields }) => (
              <li
                key={name}
                className="py-gutter-xs flex items-center justify-between gap-gutter-sm"
              >
                <div className="flex flex-col min-w-0">
                  <span className="font-body text-body-md text-on-surface">{name}</span>
                  {fields ? (
                    <span className="font-label text-label-md text-on-surface-variant">
                      {fields}
                    </span>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => downloadCsvTemplate(file, headers)}
                  className="px-gutter-sm py-1 rounded-md text-primary hover:bg-primary-soft font-label text-label-md shrink-0 whitespace-nowrap"
                >
                  받기
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <Button
            variant="primary"
            size="compact"
            onClick={() => setSubmissionModalOpen(true)}
            className="w-full gap-gutter-xs"
          >
            <Icon name="upload_file" className="text-[18px]" />
            실적 Excel 일괄 업로드 (SUB-13)
          </Button>
          <Button
            variant="secondary"
            size="compact"
            dialog="volunteer-import"
            className="w-full gap-gutter-xs"
          >
            <Icon name="volunteer_activism" className="text-[18px] text-primary" />
            봉사시간 Excel 업로드
          </Button>
        </div>
      </Card>

      {submissionModalOpen ? (
        <SubmissionExcelImportDialog onClose={() => setSubmissionModalOpen(false)} />
      ) : null}
    </>
  );
}

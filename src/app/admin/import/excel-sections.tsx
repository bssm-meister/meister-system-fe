"use client";

import { useState } from "react";
import NeisAttendanceImportDialog from "@/components/dialogs/neis-attendance-import-dialog";
import NeisGradeImportDialog from "@/components/dialogs/neis-grade-import-dialog";
import SubmissionExcelImportDialog from "@/components/dialogs/submission-excel-import-dialog";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { FilePicker } from "@/components/ui/file-picker";
import { Icon } from "@/components/ui/icon";
import { adminApi, ApiError, useAcademicYear } from "@/lib/api";

export type SessionBatchEntry = {
  taskId: string;
  label: string;
  kind: string;
  unit: string;
};

type IssuedCredential = {
  email: string;
  name: string;
  initial_password: string;
  role?: string;
  id?: string;
  student_uid?: string;
};

type ImportSummary = {
  kind: string;
  total_rows: number;
  created_count: number;
  failed_count: number;
  academic_records_created?: number;
  issued_credentials?: IssuedCredential[];
};

const templates: Array<{ name: string; file: string; headers: string; fields: string }> = [
  {
    name: "학생 명단 양식",
    file: "student_template.csv",
    headers: "email,name,student_uid,grade,class_no,number,id,department,admission_year",
    fields: "이메일 · 이름 · 학생고유번호 · 학년 · 반 · 번호 · 아이디(선택)",
  },
  {
    name: "교사 명단 양식",
    file: "teacher_template.csv",
    headers: "email,name,id",
    fields: "이메일 · 이름 · 아이디(선택)",
  },
  {
    name: "실적 일괄 등록 양식",
    file: "submission_template.csv",
    headers: "student_id,score",
    fields: "학생 ID · 점수 (.xlsx 저장 후 업로드)",
  },
];

function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function downloadCredentialsCsv(kind: string, credentials: IssuedCredential[]) {
  const lines = [
    "이름,이메일,초기비밀번호",
    ...credentials.map((item) =>
      [item.name, item.email, item.initial_password].map((v) => escapeCsvCell(String(v ?? ""))).join(","),
    ),
  ];
  const blob = new Blob([`\uFEFF${lines.join("\n")}\n`], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${kind === "교사 명단" ? "teacher" : "student"}_initial_passwords.csv`;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadCsvTemplate(filename: string, headers: string) {
  const blob = new Blob([`\uFEFF${headers}\n`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ExcelSections() {
  const { open } = useDialog();
  const { year: activeYear } = useAcademicYear();

  const [targetYear, setTargetYear] = useState<number>(activeYear);
  const [studentFile, setStudentFile] = useState<File | null>(null);
  const [teacherFile, setTeacherFile] = useState<File | null>(null);
  const [submissionModalOpen, setSubmissionModalOpen] = useState(false);
  const [gradeModalOpen, setGradeModalOpen] = useState(false);
  const [attendanceModalOpen, setAttendanceModalOpen] = useState(false);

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
      const rawCreds = Array.isArray(res.issued_credentials)
        ? (res.issued_credentials as IssuedCredential[])
        : undefined;
      setLastResult({
        kind: "학생 명단",
        total_rows: Number(res.total_rows ?? 0),
        created_count: Number(res.created_count ?? 0),
        failed_count: Number(res.failed_count ?? 0),
        academic_records_created: Number(res.academic_records_created ?? 0),
        issued_credentials: rawCreds && rawCreds.length > 0 ? rawCreds : undefined,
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
      const rawCreds = Array.isArray(res.issued_credentials)
        ? (res.issued_credentials as IssuedCredential[])
        : undefined;
      setLastResult({
        kind: "교사 명단",
        total_rows: Number(res.total_rows ?? 0),
        created_count: Number(res.created_count ?? 0),
        failed_count: Number(res.failed_count ?? 0),
        issued_credentials: rawCreds && rawCreds.length > 0 ? rawCreds : undefined,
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
      <div className="lg:col-span-2 flex flex-col gap-gutter-md">
        <Card aria-label="성적·출결·봉사·실적 Excel 일괄 등록" className="gap-gutter-md">
          <CardHeader title="성적 · 출결 · 봉사 · 실적 일괄 등록" />
          <div className="grid sm:grid-cols-2 gap-gutter-sm">
            <button
              type="button"
              onClick={() => setGradeModalOpen(true)}
              className="text-left rounded-md bg-surface-container-low hover:bg-surface-container p-gutter-md flex flex-col gap-gutter-xs transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="flex items-center gap-gutter-xs">
                <Icon name="grading" className="text-[20px] text-primary" />
                <span className="font-title text-title-md text-on-surface">성적 종합일람표</span>
              </div>
              <span className="font-body text-body-sm text-on-surface-variant">
                학기말 성적 종합일람표(.xlsx)를 올려 과목·채점 기준을 선택해 반영합니다.
              </span>
            </button>

            <button
              type="button"
              onClick={() => setAttendanceModalOpen(true)}
              className="text-left rounded-md bg-surface-container-low hover:bg-surface-container p-gutter-md flex flex-col gap-gutter-xs transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="flex items-center gap-gutter-xs">
                <Icon name="event_available" className="text-[20px] text-primary" />
                <span className="font-title text-title-md text-on-surface">출결상황</span>
              </div>
              <span className="font-body text-body-sm text-on-surface-variant">
                학교생활기록부 출결상황(.xlsx)을 저장하고 인증제 점수에 연동합니다.
              </span>
            </button>

            <button
              type="button"
              onClick={() => open("volunteer-import")}
              className="text-left rounded-md bg-surface-container-low hover:bg-surface-container p-gutter-md flex flex-col gap-gutter-xs transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="flex items-center gap-gutter-xs">
                <Icon name="volunteer_activism" className="text-[20px] text-primary" />
                <span className="font-title text-title-md text-on-surface">봉사활동상황</span>
              </div>
              <span className="font-body text-body-sm text-on-surface-variant">
                1365 표준 양식 및 학교생활기록부 봉사활동상황(.xlsx)을 자동 인식합니다.
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSubmissionModalOpen(true)}
              className="text-left rounded-md bg-surface-container-low hover:bg-surface-container p-gutter-md flex flex-col gap-gutter-xs transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="flex items-center gap-gutter-xs">
                <Icon name="upload_file" className="text-[20px] text-primary" />
                <span className="font-title text-title-md text-on-surface">실적 점수 일괄 업로드</span>
              </div>
              <span className="font-body text-body-sm text-on-surface-variant">
                평가 항목을 선택해 학생별 점수를 엑셀 파일로 한 번에 등록합니다.
              </span>
            </button>
          </div>
        </Card>

        <Card aria-label="명단 Excel 일괄 등록" className="gap-gutter-md">
          <CardHeader title="학생 · 교사 명단 일괄 등록" />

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

          {lastResult?.issued_credentials && lastResult.issued_credentials.length > 0 ? (
            <div
              role="alert"
              className="rounded-md bg-warning-container/70 text-on-warning-container px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm"
            >
              <div className="flex items-start gap-gutter-sm min-w-0">
                <Icon name="warning" className="text-[18px] shrink-0 mt-0.5" />
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="font-title text-label-lg tabular-nums">
                    초기 비밀번호 {lastResult.issued_credentials.length}건 발급 완료
                  </span>
                  <span className="font-body text-body-sm text-pretty">
                    페이지를 벗어나면 초기 비밀번호는 다시 조회할 수 없습니다. 지금 CSV를 내려받아
                    안전하게 배포해 주세요. (첫 로그인 시 비밀번호 변경 필수)
                  </span>
                </div>
              </div>
              <Button
                type="button"
                variant="primary"
                size="compact"
                onClick={() =>
                  downloadCredentialsCsv(lastResult.kind, lastResult.issued_credentials ?? [])
                }
                className="gap-gutter-xs shrink-0"
              >
                <Icon name="download" className="text-[18px]" />
                초기 비밀번호 CSV 다운로드
              </Button>
            </div>
          ) : null}

          <div className="grid md:grid-cols-2 gap-gutter-md">
            <div className="rounded-md bg-surface-container-low p-gutter-md flex flex-col gap-gutter-sm">
              <span className="font-title text-title-md text-on-surface">
                신입생 · 학생 명단 일괄 등록
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">
                <strong>NEIS 포트폴리오 업로드 양식(.xlsx)</strong>을 아이디·이메일 없이 그대로
                올리면 사전 등록되어 <code className="font-mono">/signup</code>에서 이메일로 계정을
                활성화할 수 있습니다. 불필요한 개인정보 열은 자동 제외되고 동명이인 번호{" "}
                <code className="font-mono">(1)</code>는 자동 정리됩니다.
              </span>
              <label className="flex flex-col gap-1 font-label text-label-sm text-on-surface">
                대상 학년도
                <input
                  type="number"
                  value={targetYear}
                  onChange={(e) => setTargetYear(Number(e.target.value))}
                  className="min-h-9 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest tabular-nums"
                />
              </label>
              <FilePicker
                id="student-xlsx"
                accept=".xlsx"
                file={studentFile}
                onChange={setStudentFile}
                surface="lowest"
                placeholder="학생 명단(.xlsx) 선택"
                hint="최대 2MB"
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
                아이디 · 이름 · 이메일 열이 포함된 .xlsx 파일 (최대 2MB)
              </span>
              <div className="mt-auto flex flex-col gap-gutter-sm">
                <FilePicker
                  id="teacher-xlsx"
                  accept=".xlsx"
                  file={teacherFile}
                  onChange={setTeacherFile}
                  surface="lowest"
                  placeholder="교사 명단(.xlsx) 선택"
                  hint="최대 2MB"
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
          </div>
        </Card>
      </div>

      <Card aria-label="양식 다운로드 및 안내" className="gap-gutter-md">
        <CardHeader title="양식 받기" />
        <ul className="divide-y divide-outline-variant/30">
          {templates.map(({ name, file, headers, fields }) => (
            <li
              key={name}
              className="py-gutter-xs flex items-center justify-between gap-gutter-sm"
            >
              <div className="flex flex-col min-w-0">
                <span className="font-body text-body-md text-on-surface">{name}</span>
                <span className="font-label text-label-sm text-on-surface-variant">{fields}</span>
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
        <div
          role="note"
          className="rounded-md bg-surface-container-low px-gutter-md py-gutter-sm flex items-start gap-gutter-xs"
        >
          <Icon name="info" className="text-[18px] text-primary shrink-0 mt-0.5" />
          <p className="font-body text-body-sm text-on-surface-variant leading-relaxed">
            학교생활기록부(봉사·출결) 및 학기말 성적 종합일람표는 별도 편집 없이 원본{" "}
            <code className="font-mono">.xlsx</code> 그대로 올리면 자동 인식됩니다.
          </p>
        </div>
      </Card>

      {submissionModalOpen ? (
        <SubmissionExcelImportDialog onClose={() => setSubmissionModalOpen(false)} />
      ) : null}
      {gradeModalOpen ? (
        <NeisGradeImportDialog onClose={() => setGradeModalOpen(false)} />
      ) : null}
      {attendanceModalOpen ? (
        <NeisAttendanceImportDialog onClose={() => setAttendanceModalOpen(false)} />
      ) : null}
    </>
  );
}

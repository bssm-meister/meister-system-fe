"use client";

import { useState } from "react";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { checkXlsxFile } from "@/components/dialogs/import-parts";
import { ErrorNotice } from "@/components/ui/error-notice";
import NeisAttendanceImportDialog from "@/components/dialogs/neis-attendance-import-dialog";
import NeisGradeImportDialog from "@/components/dialogs/neis-grade-import-dialog";
import SubmissionExcelImportDialog from "@/components/dialogs/submission-excel-import-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { FilePicker } from "@/components/ui/file-picker";
import { Icon } from "@/components/ui/icon";
import { adminApi, ApiError, useAcademicYear } from "@/lib/api";
import { formatStudentCode, loadStudents } from "@/app/teacher/students/students";
import { useRosterResults, type RosterKind, type RosterResult } from "./roster-results";

type RecordImport = "grade" | "attendance" | "volunteer" | "submission";

const rosterLabels: Record<RosterKind, string> = { student: "학생 명단", teacher: "교사 명단" };

const recordImports: Array<{
  id: RecordImport;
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
    id: "attendance",
    title: "출결상황",
    icon: "event_available",
    description: "출결 기록을 저장하고, 원하면 점수로도 반영합니다.",
    file: "나이스 학교생활기록부 출결상황",
  },
  {
    id: "volunteer",
    title: "봉사활동상황",
    icon: "volunteer_activism",
    description: "학생별 봉사시간을 한 번에 등록합니다.",
    file: "1365 봉사 실적 또는 나이스 봉사활동상황",
  },
  {
    id: "submission",
    title: "실적 점수",
    icon: "upload_file",
    description: "평가 항목 하나를 골라 학생별 점수를 등록합니다.",
    file: "‘양식 받기’의 실적 점수 양식을 채운 파일",
  },
];

const templates = [
  {
    name: "학생 명단 양식",
    file: "student_template.xlsx",
    fields: "이메일 · 이름 · 학생 고유번호 · 학년 · 반 · 번호 · 아이디(선택) · 학과 · 입학 연도",
  },
  {
    name: "교사 명단 양식",
    file: "teacher_template.xlsx",
    fields: "이메일 · 이름 · 아이디(선택)",
  },
  {
    name: "실적 점수 양식",
    file: "submission_template.xlsx",
    fields: "시스템 번호(학번 아님, 아래에서 찾을 수 있습니다) · 점수",
  },
];

function quoteCsvCell(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/** 엑셀이 수식으로 실행하지 않게 막는다. 값이 바뀌므로 비밀번호에는 쓰지 않는다. */
function neutralizeFormula(value: string): string {
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

function downloadCsv(filename: string, lines: string[]) {
  const blob = new Blob([`\uFEFF${lines.join("\n")}\n`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadCredentials({ kind, credentials }: RosterResult) {
  downloadCsv(`${kind}_initial_passwords.csv`, [
    "이름,이메일,초기비밀번호",
    ...credentials.map((item) =>
      [
        neutralizeFormula(item.name ?? ""),
        neutralizeFormula(item.email ?? ""),
        item.initial_password,
      ]
        .map(quoteCsvCell)
        .join(","),
    ),
  ]);
}

/** 실적 점수 양식에 적을 시스템 번호를 학번과 이름으로 찾아볼 수 있는 파일 */
function StudentNumbers() {
  const { year } = useAcademicYear();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDownload() {
    if (isLoading) return;
    setIsLoading(true);
    setError(null);
    try {
      const { items, truncated } = await loadStudents(year);
      if (items.length === 0) {
        setError(`${year}학년도에 등록된 학생이 없습니다.`);
        return;
      }
      downloadCsv(`${year}_student_numbers.csv`, [
        "시스템 번호,학번,이름",
        ...items.map((row) =>
          [
            String(row.student_id),
            formatStudentCode(row.grade, row.class_no, row.number),
            quoteCsvCell(neutralizeFormula(row.name)),
          ].join(","),
        ),
      ]);
      if (truncated) setError("학생이 너무 많아 일부만 담았습니다.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "학생 명단을 불러오지 못했습니다.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <li className="py-gutter-xs flex flex-col gap-gutter-xs">
      <div className="flex items-center justify-between gap-gutter-sm">
        <div className="flex flex-col min-w-0">
          <span className="font-body text-body-md text-on-surface">학생 번호 찾아보기</span>
          <span className="font-body text-body-sm text-on-surface-variant">
            {year}학년도 학생의 시스템 번호 · 학번 · 이름 (보기만 하는 파일)
          </span>
        </div>
        <Button
          variant="text"
          size="compact"
          aria-label="받기, 학생 번호 찾아보기"
          disabled={isLoading}
          onClick={() => void handleDownload()}
          className="shrink-0"
        >
          {isLoading ? "받는 중..." : "받기"}
        </Button>
      </div>
      {error ? <ErrorNotice>{error}</ErrorNotice> : null}
    </li>
  );
}

/** 엑셀이 수식이나 숫자로 읽어 다르게 보일 수 있는 비밀번호 */
function looksDifferentInExcel(password: string): boolean {
  return /^[=+\-@]/.test(password) || /^[\d.,eE+-]+$/.test(password);
}

function RosterResultCard({
  result,
  onDownload,
  onDismiss,
}: {
  result: RosterResult;
  onDownload: () => void;
  onDismiss: () => void;
}) {
  const { counts, credentials, isDownloaded } = result;
  const failed = counts.failed_count ?? 0;
  const isNothingCreated = counts.created_count === 0;
  const hasUnsavedPasswords = credentials.length > 0 && !isDownloaded;

  return (
    <section
      aria-label={`${result.title} 결과`}
      className="rounded-md border border-outline-variant/60 px-gutter-md py-gutter-sm flex flex-col gap-gutter-sm"
    >
      <div role="status" className="flex flex-wrap items-center gap-gutter-xs tabular-nums">
        <Icon
          name={failed > 0 || isNothingCreated ? "warning" : "check_circle"}
          className={`text-[18px] ${failed > 0 || isNothingCreated ? "text-warning" : "text-success"}`}
        />
        <strong className="font-title text-title-md text-on-surface">
          {result.title}{" "}
          {isNothingCreated ? "등록된 사람 없음" : failed > 0 ? "일부만 등록" : "등록"}
        </strong>
        {counts.total_rows !== undefined ? (
          <Badge tone="pending">전체 {counts.total_rows}명</Badge>
        ) : null}
        {counts.created_count !== undefined ? (
          <Badge tone="success">등록 {counts.created_count}명</Badge>
        ) : null}
        {counts.failed_count !== undefined ? (
          <Badge tone={failed > 0 ? "error" : "pending"}>실패 {failed}명</Badge>
        ) : null}
        {!hasUnsavedPasswords ? (
          <Button variant="text" size="sm" onClick={onDismiss} className="ml-auto">
            닫기
          </Button>
        ) : null}
      </div>
      {failed > 0 ? (
        <p className="font-body text-body-sm text-on-surface-variant">
          사용자·명단 화면에서 빠진 사람을 확인한 뒤, 그 사람만 담은 파일을 다시 올려 주세요.
        </p>
      ) : null}
      {credentials.length > 0 ? (
        <div
          className={`rounded-md px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm ${
            isDownloaded
              ? "bg-surface-container-low text-on-surface"
              : "bg-warning-container/70 text-on-warning-container"
          }`}
        >
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="font-title text-label-lg tabular-nums">
              초기 비밀번호 {credentials.length}개
              {isDownloaded ? " · 내려받음" : " · 아직 내려받지 않음"}
            </span>
            <span className="font-body text-body-sm text-pretty">
              창을 닫거나 새로고침하거나 로그아웃하면 다시 볼 수 없습니다. 파일로 내려받아 본인에게만 전달해
              주세요. 처음 로그인할 때 비밀번호를 바꿔야 합니다.
            </span>
            {credentials.some((item) => looksDifferentInExcel(item.initial_password)) ? (
              <span className="font-body text-body-sm text-pretty">
                엑셀에서 다르게 보이는 비밀번호가 있을 수 있습니다. 메모장으로 열면 발급된 그대로
                보입니다.
              </span>
            ) : null}
          </div>
          <Button
            variant={isDownloaded ? "secondary" : "primary"}
            size="compact"
            onClick={onDownload}
            className="gap-gutter-xs shrink-0"
          >
            <Icon name="download" className="text-[18px]" />
            {isDownloaded ? "다시 내려받기" : "초기 비밀번호 내려받기"}
          </Button>
        </div>
      ) : null}
    </section>
  );
}

export function ExcelSections({ onAttendanceImported }: { onAttendanceImported: () => void }) {
  const { open } = useDialog();
  const { year } = useAcademicYear();

  const [openImport, setOpenImport] = useState<Exclude<RecordImport, "volunteer"> | null>(null);
  const [files, setFiles] = useState<Record<RosterKind, File | null>>({
    student: null,
    teacher: null,
  });
  const [results, setResults] = useRosterResults();
  const [uploading, setUploading] = useState<RosterKind | null>(null);
  const [error, setError] = useState<string | null>(null);

  const closeImport = () => setOpenImport(null);

  function selectFile(kind: RosterKind, selected: File | null) {
    const problem = selected ? checkXlsxFile(selected) : null;
    setError(problem);
    setFiles((prev) => ({ ...prev, [kind]: problem ? null : selected }));
  }

  async function uploadRoster(kind: RosterKind) {
    const file = files[kind];
    if (!file || uploading) return;
    setUploading(kind);
    setError(null);
    try {
      const counts =
        kind === "student"
          ? await adminApi.batchImportStudents(file, year)
          : await adminApi.batchImportTeachers(file);
      setResults((prev) => [
        {
          id: Date.now(),
          kind,
          title: kind === "student" ? `${year}학년도 학생 명단` : rosterLabels.teacher,
          counts,
          credentials: counts.issued_credentials ?? [],
          isDownloaded: false,
        },
        ...prev,
      ]);
      setFiles((prev) => ({ ...prev, [kind]: null }));
    } catch (err) {
      setError(
        `${rosterLabels[kind]}: ${err instanceof ApiError ? err.message : "등록하지 못했습니다. 잠시 후 다시 시도해 주세요."}`,
      );
    } finally {
      setUploading(null);
    }
  }

  function rosterPicker(kind: RosterKind) {
    return (
      <div className="mt-auto flex flex-col gap-gutter-sm">
        <FilePicker
          id={`${kind}-xlsx`}
          accept=".xlsx"
          file={files[kind]}
          onChange={(selected) => selectFile(kind, selected)}
          disabled={uploading !== null}
          surface="lowest"
          placeholder={`${rosterLabels[kind]} 선택`}
          hint=".xlsx · 최대 2MB"
        />
        <Button
          variant="primary"
          size="compact"
          disabled={!files[kind] || uploading !== null}
          onClick={() => void uploadRoster(kind)}
        >
          {uploading === kind
            ? "등록하는 중..."
            : kind === "student"
              ? `${year}학년도 학생 명단 등록`
              : "교사 명단 등록"}
        </Button>
      </div>
    );
  }

  return (
    <>
      <div className="lg:col-span-2 min-w-0 flex flex-col gap-gutter-md">
        <Card aria-label="성적 · 출결 · 봉사 · 실적" className="gap-gutter-md">
          <CardHeader title="성적 · 출결 · 봉사 · 실적" />
          <div className="grid sm:grid-cols-2 gap-gutter-sm">
            {recordImports.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-haspopup="dialog"
                onClick={() =>
                  item.id === "volunteer" ? open("volunteer-import") : setOpenImport(item.id)
                }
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

        <Card aria-label="학생 · 교사 명단" className="gap-gutter-md">
          <CardHeader title="학생 · 교사 명단" />

          {error ? <ErrorNotice>{error}</ErrorNotice> : null}

          {results.map((result) => (
            <RosterResultCard
              key={result.id}
              result={result}
              onDownload={() => {
                downloadCredentials(result);
                setResults((prev) =>
                  prev.map((item) =>
                    item.id === result.id ? { ...item, isDownloaded: true } : item,
                  ),
                );
              }}
              onDismiss={() =>
                setResults((prev) => prev.filter((item) => item.id !== result.id))
              }
            />
          ))}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            <div className="min-w-0 rounded-md bg-surface-container-low p-gutter-md flex flex-col gap-gutter-sm">
              <h3 className="font-title text-title-md text-on-surface">학생 명단</h3>
              <p className="font-body text-body-sm text-on-surface-variant">
                나이스에서 받은 학생 명단 파일을 그대로 올리거나 학생 명단 양식을 채워 올리세요.
                이메일이 없는 학생은 명단에만 등록되며, 본인이 회원가입 화면에서 계정을 만듭니다.
              </p>
              <p className="font-body text-body-sm text-on-surface">
                화면 위에서 고른 <strong className="tabular-nums">{year}학년도</strong> 명단에
                등록합니다.
              </p>
              {rosterPicker("student")}
            </div>

            <div className="min-w-0 rounded-md bg-surface-container-low p-gutter-md flex flex-col gap-gutter-sm">
              <h3 className="font-title text-title-md text-on-surface">교사 명단</h3>
              <p className="font-body text-body-sm text-on-surface-variant">
                교사 명단 양식에 이메일과 이름을 채워 올리세요. 아이디는 비워 두어도 됩니다.
              </p>
              {rosterPicker("teacher")}
            </div>
          </div>
        </Card>
      </div>

      <Card aria-label="양식 받기" className="min-w-0 gap-gutter-md">
        <CardHeader title="양식 받기" />
        <ul className="divide-y divide-outline-variant/30">
          {templates.map(({ name, file, fields }) => (
            <li key={name} className="py-gutter-xs flex items-center justify-between gap-gutter-sm">
              <div className="flex flex-col min-w-0">
                <span className="font-body text-body-md text-on-surface">{name}</span>
                <span className="font-body text-body-sm text-on-surface-variant">{fields}</span>
              </div>
              <a
                href={`/templates/${file}`}
                download
                aria-label={`받기, ${name}`}
                className={buttonClass({ variant: "text", size: "compact", className: "shrink-0" })}
              >
                받기
              </a>
            </li>
          ))}
          <StudentNumbers />
        </ul>
        <p className="font-body text-body-sm text-on-surface-variant">
          양식은 엑셀 파일입니다. 첫 줄은 그대로 두고 둘째 줄부터 채워 저장한 뒤 그대로 올리세요.
        </p>
      </Card>

      {openImport === "submission" ? <SubmissionExcelImportDialog onClose={closeImport} /> : null}
      {openImport === "grade" ? <NeisGradeImportDialog onClose={closeImport} /> : null}
      {openImport === "attendance" ? (
        <NeisAttendanceImportDialog onClose={closeImport} onImported={onAttendanceImported} />
      ) : null}
    </>
  );
}

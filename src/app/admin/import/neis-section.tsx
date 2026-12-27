"use client";

import { useCallback, useEffect, useState } from "react";
import NeisExportDialog from "@/components/dialogs/neis-export-dialog";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import {
  adminApi,
  ApiError,
  tasksApi,
  useAcademicYear,
} from "@/lib/api";
import type { SchoolClass, SchoolInfo } from "@/lib/api/endpoints/admin";
import { cn } from "@/lib/cn";
import type { SessionBatchEntry } from "./excel-sections";

const cellClass = "px-gutter-md py-gutter-sm whitespace-nowrap";
const headClass = cn(cellClass, "font-label text-label-md text-on-surface-variant");

export function NeisSection({
  onTaskCreated,
}: {
  onTaskCreated?: (entry: SessionBatchEntry) => void;
}) {
  const { open } = useDialog();
  const { year: activeYear, years } = useAcademicYear();

  const [schoolInfo, setSchoolInfo] = useState<SchoolInfo | null>(null);
  const [selectedYear, setSelectedYear] = useState<number>(activeYear);
  const [grade, setGrade] = useState<number | "">("");
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [exportOpen, setExportOpen] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const yearOptions = years.includes(selectedYear) ? years : [selectedYear, ...years];

  const loadClasses = useCallback(async (yr: number, gr: number | "") => {
    setIsLoading(true);
    setError(null);
    try {
      const rows = await adminApi.neisClasses({
        year: yr,
        grade: gr === "" ? undefined : gr,
      });
      setClasses(Array.isArray(rows) ? rows : []);
    } catch (err) {
      setClasses([]);
      setError(err instanceof ApiError ? err.message : "NEIS 학급 목록을 불러오지 못했습니다.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void adminApi
      .neisSchoolInfo()
      .then((info) => setSchoolInfo(info))
      .catch(() => setSchoolInfo(null));
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadClasses(selectedYear, grade);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [grade, loadClasses, selectedYear]);

  function openPreview(targetGrade: number, targetClassNo: number) {
    open("neis-preview", {
      data: {
        year: selectedYear,
        grade: targetGrade,
        classNo: targetClassNo,
        onSynced: () => void loadClasses(selectedYear, grade),
      },
    });
  }

  async function enqueueSync(targetGrade: number, targetClassNo: number) {
    if (isSyncing) return;
    setIsSyncing(true);
    setError(null);
    try {
      const task = await tasksApi.create({
        task_type: "NEIS_SYNC",
        payload: {
          year: selectedYear,
          grade: targetGrade,
          class_no: targetClassNo,
          dry_run: false,
        },
      });
      const label = `${selectedYear}학년도 ${targetGrade}-${targetClassNo} NEIS 동기화`;
      onTaskCreated?.({
        taskId: task.task_id,
        label,
        kind: "NEIS 동기화",
        unit: "명",
      });
      open("batch-progress", {
        data: {
          taskId: task.task_id,
          title: label,
          unit: "명",
          onComplete: () => void loadClasses(selectedYear, grade),
        },
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "NEIS 동기화 작업 등록에 실패했습니다.");
    } finally {
      setIsSyncing(false);
    }
  }

  return (
    <Card aria-label="NEIS 학급 조회" className="gap-gutter-sm lg:gap-gutter-md">
      <CardHeader title="NEIS 학급 조회" divided={false}>
        <div className="flex flex-wrap items-center gap-gutter-xs">
          {schoolInfo ? (
            <Badge tone={schoolInfo.api_status === "OK" ? "success" : "info"}>
              {schoolInfo.school_name} ({schoolInfo.school_code}) · {schoolInfo.api_status}
            </Badge>
          ) : null}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setExportOpen(true)}
            className="gap-gutter-xs"
          >
            <Icon name="download" className="text-[16px] text-primary" />
            생기부 검토용 내보내기
          </Button>
        </div>
      </CardHeader>

      <div className="flex flex-wrap items-center gap-gutter-xs lg:gap-gutter-sm">
        <select
          aria-label="학년도 선택"
          value={selectedYear}
          onChange={(e) => setSelectedYear(Number(e.target.value))}
          className="min-h-10 px-gutter-md rounded-md border border-outline-variant/60 bg-surface-container-low font-label text-label-md tabular-nums"
        >
          {yearOptions.map((y) => (
            <option key={y} value={y}>
              {y}학년도
            </option>
          ))}
        </select>
        <select
          aria-label="학년 선택"
          value={grade}
          onChange={(e) => setGrade(e.target.value ? Number(e.target.value) : "")}
          className="min-h-10 px-gutter-md rounded-md border border-outline-variant/60 bg-surface-container-low font-label text-label-md"
        >
          <option value="">전체 학년</option>
          <option value={1}>1학년</option>
          <option value={2}>2학년</option>
          <option value={3}>3학년</option>
        </select>
        <Button
          variant="tonal"
          size="compact"
          disabled={isLoading}
          onClick={() => void loadClasses(selectedYear, grade)}
          className="gap-gutter-xs"
        >
          <Icon name="refresh" className="text-[18px]" />
          새로고침
        </Button>
        <Button
          variant="secondary"
          size="compact"
          onClick={() => openPreview(grade === "" ? 1 : grade, 1)}
          className="gap-gutter-xs ml-auto"
        >
          <Icon name="difference" className="text-[18px] text-primary" />
          XLSX 명렬 비교 미리보기
        </Button>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-md bg-error-container px-gutter-md py-gutter-sm text-error font-body text-body-sm"
        >
          {error}
        </div>
      ) : null}

      <ul className="flex flex-col gap-gutter-xs lg:hidden">
        {isLoading ? (
          <li className="text-body-sm text-on-surface-variant">학급 목록을 불러오는 중...</li>
        ) : classes.length === 0 ? (
          <li className="text-body-sm text-on-surface-variant">조회된 학급이 없습니다.</li>
        ) : (
          classes.map((cls) => (
            <li
              key={`${cls.grade}-${cls.class_no}`}
              className="rounded-sm bg-surface-container-low p-gutter-sm flex items-center justify-between gap-gutter-sm"
            >
              <div className="flex flex-col min-w-0">
                <span className="font-label text-label-lg text-on-surface">
                  {cls.grade}학년 {cls.class_no}반 ({cls.class_name})
                </span>
                <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                  담임: {cls.homeroom_teacher ?? "미지정"} · 학생 {cls.student_count}명
                </span>
              </div>
              <Button
                variant="tonal"
                size="sm"
                onClick={() => openPreview(cls.grade, cls.class_no)}
              >
                비교
              </Button>
            </li>
          ))
        )}
      </ul>

      <div className="max-lg:hidden overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
            <tr>
              <th scope="col" className={headClass}>
                학년/반
              </th>
              <th scope="col" className={headClass}>
                학급명
              </th>
              <th scope="col" className={headClass}>
                담임 교사
              </th>
              <th scope="col" className={cn(headClass, "text-right")}>
                등록 학생
              </th>
              <th scope="col" className={cn(headClass, "text-right")}>
                작업
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/30 font-body text-body-md text-on-surface tabular-nums">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="px-gutter-md py-gutter-lg text-center text-on-surface-variant">
                  NEIS 학급 목록을 불러오는 중입니다...
                </td>
              </tr>
            ) : classes.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-gutter-md py-gutter-lg text-center text-on-surface-variant">
                  조회된 학급이 없습니다.
                </td>
              </tr>
            ) : (
              classes.map((cls) => (
                <tr key={`${cls.grade}-${cls.class_no}`}>
                  <td className={cn(cellClass, "font-title text-title-md")}>
                    {cls.grade}학년 {cls.class_no}반
                  </td>
                  <td className={cellClass}>{cls.class_name}</td>
                  <td className={cellClass}>{cls.homeroom_teacher ?? "미지정"}</td>
                  <td className={cn(cellClass, "text-right")}>{cls.student_count}명</td>
                  <td className={cn(cellClass, "text-right")}>
                    <div className="inline-flex items-center gap-gutter-xs">
                      <Button
                        variant="tonal"
                        size="sm"
                        onClick={() => openPreview(cls.grade, cls.class_no)}
                      >
                        미리보기
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={isSyncing}
                        onClick={() => void enqueueSync(cls.grade, cls.class_no)}
                      >
                        배치 동기화
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {exportOpen ? (
        <NeisExportDialog
          year={selectedYear}
          grade={grade}
          onClose={() => setExportOpen(false)}
        />
      ) : null}
    </Card>
  );
}

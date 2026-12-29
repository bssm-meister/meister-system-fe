"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { DeleteConfirmData } from "@/components/dialogs/delete-confirm-dialog";
import { useDialog } from "@/components/dialogs/dialog-provider";
import type { PointsEditData } from "@/components/dialogs/points-edit-dialog";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageMain, PageTitle } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { EmptyCard } from "@/components/ui/list-card";
import { EmptyRow } from "@/components/ui/table-rows";
import { ApiError, apiGet, pointsApi, teacherApi, useAcademicYear, useAuth } from "@/lib/api";
import type { PointType, PointView, RuleView, ThresholdStudent } from "@/lib/api/endpoints/points";
import { cn } from "@/lib/cn";
import { GrantForm, type TeacherStudentOption } from "./grant-form";

const columns: Array<{ caption: string; className?: string }> = [
  { caption: "발생일" },
  { caption: "학생" },
  { caption: "구분" },
  { caption: "생활규정 항목" },
  { caption: "점수", className: "text-right" },
  { caption: "부여 교사" },
];

const filterClass =
  "shrink-0 min-h-9 lg:min-h-10 pl-gutter-sm lg:pl-gutter-md pr-gutter-xl py-gutter-xs rounded-sm lg:rounded-md border border-outline-variant lg:border-outline-variant/50 bg-surface-container-lowest font-label text-label-md lg:text-label-lg text-on-surface tabular-nums focus:outline-hidden focus:ring-2 focus:ring-primary/40";

const cellClass = "px-gutter-sm py-gutter-sm whitespace-nowrap";

function formatStudentCode(student: TeacherStudentOption): string {
  return `${student.grade}${student.class_no}${String(student.number).padStart(2, "0")}`;
}

function formatScore(type: PointType, value: number): string {
  return type === "MERIT" ? `+${Math.abs(value)}` : `−${Math.abs(value)}`;
}

export function PointsWorkspace({ breadcrumbRoot }: { breadcrumbRoot?: string }) {
  const { user } = useAuth();
  const { year } = useAcademicYear();
  const { open } = useDialog();

  const [records, setRecords] = useState<PointView[]>([]);
  const [rules, setRules] = useState<RuleView[]>([]);
  const [students, setStudents] = useState<TeacherStudentOption[]>([]);
  const [studentSearch, setStudentSearch] = useState("");
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [thresholds, setThresholds] = useState<ThresholdStudent[]>([]);
  const [thresholdLevel, setThresholdLevel] = useState<10 | 20>(10);
  const [mineOnly, setMineOnly] = useState(false);
  const [kindFilter, setKindFilter] = useState<"" | PointType>("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const studentMap = useMemo(() => {
    const map = new Map<number, TeacherStudentOption>();
    for (const s of students) map.set(s.student_id, s);
    return map;
  }, [students]);

  const userRole = user?.role;
  const userGrade = user?.grade ?? undefined;
  const userClassNo = user?.class_no ?? undefined;

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadKey((key) => key + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [pointsRes, rulesRes, thresholdRes] = await Promise.all([
          pointsApi.list({
            year: year || undefined,
            type: kindFilter || undefined,
            page: 1,
            size: 100,
          }),
          apiGet<RuleView[]>("/merit/rules", { year: year || undefined, is_active: true }),
          userRole === "teacher" && userGrade && userClassNo
            ? apiGet<ThresholdStudent[]>("/points/notifications/threshold", {
                level: thresholdLevel,
                year: year || undefined,
                grade: userGrade,
                class_no: userClassNo,
              }).catch(() => [])
            : Promise.resolve([]),
        ]);
        if (cancelled) return;
        setRecords(Array.isArray(pointsRes.data?.items) ? pointsRes.data.items : []);
        setRules(Array.isArray(rulesRes) ? rulesRes : []);
        setThresholds(Array.isArray(thresholdRes) ? thresholdRes : []);
        setError(null);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : "상벌점 목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [year, kindFilter, thresholdLevel, userRole, userGrade, userClassNo, reloadKey]);

  // 전교생(scope: "all") 조회 — 교과/비담임 교사 및 관리자도 모든 학생에게 학번·이름 검색 가능 (전체 페이지 로드)
  useEffect(() => {
    let cancelled = false;
    const trimmed = studentSearch.trim();
    const isCodePrefix = /^\d{1,4}$/.test(trimmed);
    const timer = window.setTimeout(() => {
      setLoadingStudents(true);
      void (async () => {
        try {
          const all: TeacherStudentOption[] = [];
          const gradeHint = isCodePrefix && trimmed.length >= 1 ? Number(trimmed[0]) : undefined;
          const classHint = isCodePrefix && trimmed.length >= 2 ? Number(trimmed[1]) : undefined;
          const validClassHint =
            gradeHint !== undefined &&
            gradeHint >= 1 &&
            gradeHint <= 3 &&
            classHint !== undefined &&
            classHint >= 1 &&
            classHint <= 9;

          let currentPage = 1;
          let totalPages = 1;
          while (currentPage <= totalPages && currentPage <= 10) {
            const studentsRes = await teacherApi.students({
              year: year || undefined,
              scope: "all",
              ...(validClassHint ? { grade: gradeHint, class_no: classHint } : {}),
              ...(trimmed && !isCodePrefix ? { search: trimmed } : {}),
              page: currentPage,
              size: 100,
            });
            const chunk = Array.isArray(studentsRes.data)
              ? (studentsRes.data as TeacherStudentOption[])
              : [];
            all.push(...chunk);
            const meta = studentsRes.metadata as { total_pages?: number } | null;
            totalPages = meta?.total_pages ?? 1;
            if (chunk.length < 100) break;
            currentPage += 1;
          }

          if (!cancelled) {
            setStudents((prev) => {
              if (!trimmed) return all;
              const merged = new Map<number, TeacherStudentOption>();
              for (const s of prev) merged.set(s.student_id, s);
              for (const s of all) merged.set(s.student_id, s);
              return Array.from(merged.values());
            });
          }
        } catch {
          // 전교생 목록 실패 시 빈 목록 유지 (오류 배너로 내역 조회를 가리지 않음)
        } finally {
          if (!cancelled) setLoadingStudents(false);
        }
      })();
    }, trimmed ? 200 : 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [year, studentSearch]);

  function canMutate(record: PointView): boolean {
    if (user?.role === "admin") return true;
    return Boolean(user?.name && record.assigned_by_name === user.name);
  }

  const visible = records.filter((record) => {
    if (mineOnly && !canMutate(record)) return false;
    const student = studentMap.get(record.student_id);
    const studentLabel = student
      ? `${student.name} ${formatStudentCode(student)}`
      : `학생 #${record.student_id}`;
    const q = query.trim();
    if (!q) return true;
    return `${studentLabel} ${record.rule_name ?? ""} ${record.reason}`.includes(q);
  });

  function edit(record: PointView) {
    const student = studentMap.get(record.student_id);
    const data: PointsEditData = {
      id: String(record.point_id),
      pointId: record.point_id,
      version: record.version,
      date: record.occurred_at,
      name: student?.name ?? `학생 #${record.student_id}`,
      studentId: student ? formatStudentCode(student) : String(record.student_id),
      kind: record.type === "MERIT" ? "상점" : "벌점",
      item: record.rule_name ?? record.reason,
      points: Math.abs(record.points),
      grantedBy: record.assigned_by_name ?? "",
      reason: record.reason,
      onSaved: () => void load(),
      onConflict: () => void load(),
    };
    open("points-edit", { data });
  }

  function remove(record: PointView) {
    const student = studentMap.get(record.student_id);
    const studentLabel = student
      ? `${student.name} ${formatStudentCode(student)}`
      : `학생 #${record.student_id}`;
    const data: DeleteConfirmData = {
      target: `${studentLabel} · ${record.rule_name ?? record.reason} ${formatScore(record.type, record.points)}점`,
    };
    open("delete-confirm", {
      data,
      // DELETE /points/{point_id}는 본문 없이 호출한다.
      onSubmit: async () => {
        await pointsApi.remove(record.point_id);
        await load();
      },
    });
  }

  const rootLabel = breadcrumbRoot ?? (user?.role === "admin" ? "관리자" : "교사");
  const isNonHomeroomTeacher = user?.role === "teacher" && !(user?.grade && user?.class_no);
  const caption =
    user?.name && user?.position && user?.grade && user?.class_no
      ? `${user.name} · ${user.position} ${user.grade}학년 ${user.class_no}반`
      : user?.name ?? undefined;

  return (
    <PageMain>
      <div className="flex flex-col gap-gutter-sm">
        <Breadcrumb items={[rootLabel, "상벌점 관리"]} />
        <div className="flex items-end lg:items-center justify-between gap-gutter-sm lg:gap-gutter-md">
          <PageTitle mobileCaption={caption}>상벌점 관리</PageTitle>
          {!isNonHomeroomTeacher ? (
            <Button
              variant="secondary"
              size="compact"
              aria-pressed={mineOnly}
              onClick={() => setMineOnly((value) => !value)}
              className="shrink-0 gap-gutter-xs whitespace-nowrap max-lg:min-h-9 max-lg:rounded-sm max-lg:px-gutter-sm max-lg:text-label-md aria-pressed:border-primary/40 aria-pressed:bg-primary-soft aria-pressed:text-primary"
            >
              <Icon name="person" className="text-[16px] lg:text-[18px] text-primary" />
              내가 부여한 내역만
            </Button>
          ) : null}
        </div>
      </div>
      {error ? (
        <div
          role="alert"
          className="rounded-md bg-error-container text-error px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm font-body text-body-sm"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void load()}
            className="font-label text-label-md underline shrink-0"
          >
            다시 시도
          </button>
        </div>
      ) : null}
      {user?.role === "teacher" && thresholds.length > 0 ? (
        <section
          aria-label="순벌점 임계 알림 학생"
          className="rounded-md bg-warning-container/60 border border-warning/30 p-gutter-md flex flex-col gap-gutter-xs"
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-xs font-title text-title-md text-on-warning-container">
              <Icon name="warning" className="text-[18px] text-warning" />
              순벌점 {thresholdLevel}점 이상 알림 대상 ({thresholds.length}명)
            </div>
            <div className="flex items-center gap-gutter-xs">
              {([10, 20] as const).map((lv) => (
                <button
                  key={lv}
                  type="button"
                  onClick={() => setThresholdLevel(lv)}
                  className={cn(
                    "px-gutter-sm py-0.5 rounded-full font-label text-label-sm tabular-nums",
                    thresholdLevel === lv
                      ? "bg-warning text-on-primary"
                      : "bg-surface-container-lowest text-on-surface-variant",
                  )}
                >
                  {lv}점+
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-xs">
            {thresholds.map((item) => (
              <Badge key={item.student_id} tone="warning" className="tabular-nums">
                {item.name} {item.student_number} · 순벌점 {item.net_demerit}
              </Badge>
            ))}
          </div>
        </section>
      ) : null}
      <div className="flex max-lg:flex-col lg:items-start gap-gutter-md">
        <div className="flex-1 min-w-0 flex flex-col gap-gutter-md lg:gap-gutter-sm">
          <div className="flex max-lg:flex-col lg:flex-wrap lg:items-center gap-gutter-sm">
            <div className="flex items-center gap-gutter-xs lg:gap-gutter-sm max-lg:overflow-x-auto">
              <select
                aria-label="구분 필터"
                className={filterClass}
                value={kindFilter}
                onChange={(event) => setKindFilter(event.target.value as "" | PointType)}
              >
                <option value="">구분 전체</option>
                <option value="MERIT">상점</option>
                <option value="DEMERIT">벌점</option>
              </select>
            </div>
            <div className="relative lg:flex-1 lg:min-w-[160px]">
              <Icon
                name="search"
                className="text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
              />
              <input
                type="search"
                placeholder="학생·규정 항목·사유"
                aria-label="학생·규정 항목·사유"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="w-full min-h-10 pl-9 pr-gutter-sm py-gutter-xs rounded-sm lg:rounded-md border border-outline-variant lg:border-outline-variant/50 bg-surface-container-lowest font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:ring-2 focus:ring-primary/40"
              />
            </div>
          </div>
          <section aria-label="상벌점 내역">
            <ul className="flex flex-col gap-gutter-sm lg:hidden">
              {loading ? (
                <li>
                  <EmptyCard>상벌점 내역을 불러오는 중입니다...</EmptyCard>
                </li>
              ) : visible.length === 0 ? (
                <li>
                  <EmptyCard>조건에 맞는 내역이 없습니다.</EmptyCard>
                </li>
              ) : (
                visible.map((record) => {
                  const student = studentMap.get(record.student_id);
                  const studentLabel = student
                    ? `${student.name} ${formatStudentCode(student)}`
                    : `학생 #${record.student_id}`;
                  return (
                    <li
                      key={record.point_id}
                      className="rounded-md bg-surface-container-lowest border border-outline-variant/60 p-gutter-md flex flex-col gap-gutter-xs"
                    >
                      <div className="flex items-center justify-between gap-gutter-sm">
                        <div className="flex flex-col min-w-0">
                          <span className="font-label text-label-lg text-on-surface truncate">
                            {studentLabel} · {record.rule_name ?? record.reason}
                          </span>
                          <span className="font-body text-body-sm text-on-surface-variant tabular-nums truncate">
                            {record.occurred_at} · {record.assigned_by_name ?? "교사"}
                          </span>
                        </div>
                        <div className="flex items-center gap-gutter-xs shrink-0">
                          <span
                            className={cn(
                              "font-title text-title-md tabular-nums",
                              record.type === "MERIT" ? "text-primary" : "text-error",
                            )}
                          >
                            {formatScore(record.type, record.points)}
                          </span>
                          <Badge
                            tone={record.type === "MERIT" ? "primary" : "error"}
                            size="sm"
                          >
                            {record.type === "MERIT" ? "상점" : "벌점"}
                          </Badge>
                        </div>
                      </div>
                      {canMutate(record) ? (
                        <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs border-t border-outline-variant/30">
                          <RecordActions
                            label={`${studentLabel} ${record.rule_name ?? ""}`}
                            onEdit={() => edit(record)}
                            onRemove={() => remove(record)}
                          />
                        </div>
                      ) : null}
                    </li>
                  );
                })
              )}
            </ul>
            <div className="bg-surface-container-lowest rounded-lg overflow-hidden max-lg:hidden">
              <table className="w-full border-collapse text-left">
                <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                  <tr>
                    {columns.map((column) => (
                      <th
                        key={column.caption}
                        scope="col"
                        className={cn(
                          cellClass,
                          "font-label text-label-md text-on-surface-variant",
                          column.className,
                        )}
                      >
                        {column.caption}
                      </th>
                    ))}
                    <th scope="col" className={cellClass}>
                      <span className="sr-only">작업</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/30 font-body text-body-md text-on-surface-variant">
                  {loading ? (
                    <EmptyRow colSpan={columns.length + 1}>
                      상벌점 내역을 불러오는 중입니다...
                    </EmptyRow>
                  ) : visible.length === 0 ? (
                    <EmptyRow colSpan={columns.length + 1}>조건에 맞는 내역이 없습니다.</EmptyRow>
                  ) : (
                    visible.map((record) => {
                      const student = studentMap.get(record.student_id);
                      const studentName = student?.name ?? `학생 #${record.student_id}`;
                      const studentCode = student ? formatStudentCode(student) : "";
                      return (
                        <tr
                          key={record.point_id}
                          className="hover:bg-surface-container-low/40 transition-colors duration-state-change"
                        >
                          <td className={cn(cellClass, "tabular-nums")}>{record.occurred_at}</td>
                          <td className={cellClass}>
                            <div className="flex items-center gap-gutter-xs">
                              <span className="font-title text-title-md text-on-surface">
                                {studentName}
                              </span>
                              {studentCode ? (
                                <span className="font-label text-label-md tabular-nums">
                                  {studentCode}
                                </span>
                              ) : null}
                            </div>
                          </td>
                          <td className={cellClass}>
                            <Badge tone={record.type === "MERIT" ? "primary" : "error"}>
                              {record.type === "MERIT" ? "상점" : "벌점"}
                            </Badge>
                          </td>
                          <td className={cn(cellClass, "text-on-surface")}>
                            <div>{record.rule_name ?? record.reason}</div>
                            {record.rule_name && record.reason ? (
                              <div className="font-body text-body-sm text-on-surface-variant">
                                {record.reason}
                              </div>
                            ) : null}
                          </td>
                          <td
                            className={cn(
                              cellClass,
                              "text-right font-title text-title-md tabular-nums",
                              record.type === "MERIT" ? "text-primary" : "text-error",
                            )}
                          >
                            {formatScore(record.type, record.points)}
                          </td>
                          <td className={cn(cellClass, canMutate(record) && "text-on-surface")}>
                            {record.assigned_by_name ?? "—"}
                          </td>
                          <td className={cn(cellClass, "text-right")}>
                            {canMutate(record) ? (
                              <div className="inline-flex items-center gap-gutter-xs">
                                <RecordActions
                                  label={`${studentName} ${record.rule_name ?? ""}`}
                                  onEdit={() => edit(record)}
                                  onRemove={() => remove(record)}
                                />
                              </div>
                            ) : null}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
          <p className="font-body text-body-sm text-on-surface-variant lg:px-gutter-xs text-pretty">
            수정·삭제는 부여한 교사 본인만 할 수 있습니다. 부여 교사가 삭제된 내역은 관리자가
            처리합니다.
          </p>
        </div>
        <GrantForm
          students={students}
          rules={rules}
          onGranted={() => void load()}
          onSearchStudents={setStudentSearch}
          loadingStudents={loadingStudents}
        />
      </div>
    </PageMain>
  );
}

function RecordActions({
  label,
  onEdit,
  onRemove,
}: {
  label: string;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const className =
    "lg:px-1.5 lg:py-1 rounded-sm font-label text-label-md transition-colors duration-state-change max-lg:hover:underline focus-visible:outline-2 outline-primary";

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`${label} 수정`}
        onClick={onEdit}
        className={cn(className, "text-primary lg:hover:bg-primary-soft")}
      >
        수정
      </button>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`${label} 삭제`}
        onClick={onRemove}
        className={cn(className, "text-error lg:hover:bg-error-container")}
      >
        삭제
      </button>
    </>
  );
}

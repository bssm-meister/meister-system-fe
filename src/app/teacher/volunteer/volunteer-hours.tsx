"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useDialog } from "@/components/dialogs/dialog-provider";
import type { VolunteerEditData } from "@/components/dialogs/volunteer-edit-dialog";
import type { VolunteerReviewData } from "@/components/dialogs/volunteer-review-dialog";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageTitle } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { EmptyCard } from "@/components/ui/list-card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { EmptyRow } from "@/components/ui/table-rows";
import {
  ApiError,
  isOptimisticLockConflict,
  useAcademicYear,
  useAuth,
  volunteerApi,
} from "@/lib/api";
import type {
  VolunteerPlanView,
  VolunteerRecordView,
  VolunteerSummaryRow,
} from "@/lib/api/endpoints/volunteer";
import { cn } from "@/lib/cn";

const columns = ["학생", "누적 인정", "목표 대비", "미달 시간", "대기", "관리"];
const cellClass = "px-gutter-md py-gutter-sm whitespace-nowrap";
const APPROVED_PAGE_SIZE = 100;

function getRecordId(record: VolunteerRecordView): number {
  const raw = record as Record<string, unknown>;
  return Number(raw.volunteer_id ?? record.record_id ?? 0);
}

function getRecordHours(record: VolunteerRecordView): number {
  const raw = record as Record<string, unknown>;
  return Number(raw.applied_hours ?? record.requested_hours ?? 0);
}

function getApprovedHours(record: VolunteerRecordView): number {
  if (record.approved_hours !== null && record.approved_hours !== undefined) {
    return Number(record.approved_hours);
  }
  return getRecordHours(record);
}

function getSourceLabel(source: unknown): string {
  switch (source) {
    case "STUDENT":
      return "학생 신청";
    case "TEACHER":
      return "교사 부여";
    case "EXCEL_1365":
      return "1365";
    case "EXCEL_NEIS":
      return "NEIS";
    default:
      return String(source ?? "");
  }
}

function getPlanHours(plan: VolunteerPlanView): number {
  const raw = plan as Record<string, unknown>;
  return Number(raw.estimated_hours ?? plan.planned_hours ?? 0);
}

export function VolunteerHours({ breadcrumbRoot }: { breadcrumbRoot?: string }) {
  const { user } = useAuth();
  const { year } = useAcademicYear();
  const { open } = useDialog();

  const isAdmin = user?.role === "admin";
  const rootLabel = breadcrumbRoot ?? (isAdmin ? "관리자" : "교사");

  const [tab, setTab] = useState<0 | 1 | 2>(0);
  const [underGoalOnly, setUnderGoalOnly] = useState(false);
  const [gradeFilter, setGradeFilter] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [approvedSearch, setApprovedSearch] = useState("");
  const [goalHours, setGoalHours] = useState(85);
  const [summaries, setSummaries] = useState<VolunteerSummaryRow[]>([]);
  const [pendingRecords, setPendingRecords] = useState<VolunteerRecordView[]>([]);
  const [approvedRecords, setApprovedRecords] = useState<VolunteerRecordView[]>([]);
  const [approvedTotal, setApprovedTotal] = useState(0);
  const [approvedPageState, setApprovedPageState] = useState<{ year: typeof year; page: number }>({
    year,
    page: 1,
  });
  const approvedPage = approvedPageState.year === year ? approvedPageState.page : 1;
  const setApprovedPage = useCallback(
    (next: number | ((prev: number) => number)) => {
      setApprovedPageState((prev) => {
        const base = prev.year === year ? prev.page : 1;
        return { year, page: typeof next === "function" ? next(base) : next };
      });
    },
    [year],
  );
  const [allStudentSummaries, setAllStudentSummaries] = useState<VolunteerSummaryRow[]>([]);
  const [pendingPlans, setPendingPlans] = useState<VolunteerPlanView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyPlanId, setBusyPlanId] = useState<number | null>(null);
  const [busyRecordId, setBusyRecordId] = useState<number | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const isHomeroom = user?.position === "정담임" || user?.position === "부담임";
  const [scope, setScope] = useState<"mine" | "all">(() => (isHomeroom ? "mine" : "all"));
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
        const effectiveGrade =
          scope === "mine" ? userGrade : gradeFilter ? Number(gradeFilter) : undefined;
        const effectiveClassNo =
          scope === "mine" ? userClassNo : classFilter ? Number(classFilter) : undefined;
        const needsAllSummaries =
          (isAdmin && scope !== "all") || Boolean(gradeFilter) || Boolean(classFilter);
        const [summaryRes, allSummaryRes, recordsRes, approvedRes, plansRes, criteriaRes] =
          await Promise.all([
            volunteerApi.summary({
              year: year || undefined,
              grade: effectiveGrade,
              class_no: effectiveClassNo,
              scope,
              page: 1,
              size: 100,
            }),
            needsAllSummaries
              ? volunteerApi.summary({
                  year: year || undefined,
                  scope: isAdmin ? "all" : scope,
                  page: 1,
                  size: 100,
                })
              : Promise.resolve(null),
            volunteerApi.listRecords({
              year: year || undefined,
              status: "SUBMITTED",
              scope,
              page: 1,
              size: 100,
            }),
            volunteerApi.listRecords({
              year: year || undefined,
              status: "APPROVED",
              scope: isAdmin ? "all" : scope,
              page: approvedPage,
              size: APPROVED_PAGE_SIZE,
            }),
            volunteerApi.listPlans({
              year: year || undefined,
              status: "SUBMITTED",
              scope,
              page: 1,
              size: 100,
            }),
            volunteerApi.getCriteria({ year: year || undefined }).catch(() => null),
          ]);
        if (cancelled) return;
        const summaryItems = Array.isArray(summaryRes.data?.items) ? summaryRes.data.items : [];
        setSummaries(summaryItems);
        setAllStudentSummaries(
          allSummaryRes && Array.isArray(allSummaryRes.data?.items)
            ? allSummaryRes.data.items
            : summaryItems,
        );
        setPendingRecords(Array.isArray(recordsRes.data?.items) ? recordsRes.data.items : []);
        setApprovedRecords(
          approvedRes && Array.isArray(approvedRes.data?.items) ? approvedRes.data.items : [],
        );
        setApprovedTotal(
          approvedRes && typeof approvedRes.data?.total === "number"
            ? approvedRes.data.total
            : 0,
        );
        setPendingPlans(Array.isArray(plansRes.data?.items) ? plansRes.data.items : []);
        if (criteriaRes?.graduation_goal_hours) {
          setGoalHours(criteriaRes.graduation_goal_hours);
        }
        setError(null);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : "봉사시간 현황을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [year, scope, gradeFilter, classFilter, userGrade, userClassNo, isAdmin, approvedPage, reloadKey]);

  const pendingByStudent = useMemo(() => {
    const map = new Map<number, VolunteerRecordView[]>();
    for (const rec of pendingRecords) {
      const list = map.get(rec.student_id) ?? [];
      list.push(rec);
      map.set(rec.student_id, list);
    }
    return map;
  }, [pendingRecords]);

  const studentNameById = useMemo(() => {
    const map = new Map<number, string>();
    for (const s of allStudentSummaries) {
      map.set(s.student_id, `${s.name} ${s.student_number}`);
    }
    for (const s of summaries) {
      map.set(s.student_id, `${s.name} ${s.student_number}`);
    }
    return map;
  }, [allStudentSummaries, summaries]);

  const visibleSummaries = summaries.filter((row) => {
    if (underGoalOnly && row.cumulative_hours >= goalHours) return false;
    return true;
  });

  const visibleApprovedRecords = useMemo(() => {
    const q = approvedSearch.trim().toLowerCase();
    return approvedRecords.filter((rec) => {
      if (!q) return true;
      const studentLabel = (studentNameById.get(rec.student_id) ?? "").toLowerCase();
      return (
        studentLabel.includes(q) ||
        rec.title.toLowerCase().includes(q) ||
        (rec.organization ?? "").toLowerCase().includes(q) ||
        (rec.activity_date ?? "").includes(q)
      );
    });
  }, [approvedRecords, approvedSearch, studentNameById]);

  function openGrant(studentIds?: number[]) {
    open("volunteer-grant", {
      data: {
        studentIds,
        onSaved: () => void load(),
      },
    });
  }

  function openEdit(record: VolunteerRecordView, studentLabel: string) {
    const recordId = getRecordId(record);
    const data: VolunteerEditData = {
      recordId,
      version: record.version,
      student: studentLabel,
      title: record.title,
      organization: record.organization ?? "",
      date: record.activity_date,
      appliedHours: getRecordHours(record),
      approvedHours: getApprovedHours(record),
      activityContent: typeof record.activity_content === "string" ? record.activity_content : "",
      reviewComment: record.review_comment ?? "",
      isDisciplinary: Boolean(record.is_disciplinary),
      onSaved: () => void load(),
      onConflict: () => void load(),
    };
    open("volunteer-edit", { data });
  }

  async function handleDeleteApprovedRecord(record: VolunteerRecordView, studentLabel: string) {
    const recordId = getRecordId(record);
    if (!recordId) return;
    const ok = window.confirm(
      `${studentLabel} 학생의 「${record.title}」(${getApprovedHours(record)}h) 승인 봉사 실적을 삭제할까요?\n삭제 시 누적 봉사시간에서 제외되며 감사 로그에 기록됩니다.`,
    );
    if (!ok) return;
    setError(null);
    setBusyRecordId(recordId);
    try {
      await volunteerApi.deleteRecord(recordId, record.version);
      await load();
    } catch (err) {
      if (isOptimisticLockConflict(err)) {
        setError("다른 사용자가 먼저 변경했습니다. 목록을 새로고침합니다.");
        await load();
      } else {
        setError(err instanceof ApiError ? err.message : "봉사 실적 삭제 중 오류가 발생했습니다.");
      }
    } finally {
      setBusyRecordId(null);
    }
  }

  function openReview(record: VolunteerRecordView, accumulated: number, studentLabel: string) {
    const recordId = getRecordId(record);
    const requested = getRecordHours(record);
    const data: VolunteerReviewData = {
      recordId,
      version: record.version,
      student: studentLabel,
      activity: record.title,
      date: record.activity_date,
      requested,
      accumulated,
      hours: Math.min(requested, 8),
      reason: "",
      hasAttachment: Boolean(record.attachment_path),
      onSaved: () => void load(),
      onConflict: () => void load(),
    };
    open("volunteer-review", { data });
  }

  async function handleReviewPlan(plan: VolunteerPlanView, status: "APPROVED" | "REJECTED") {
    setError(null);
    setBusyPlanId(plan.plan_id);
    try {
      await volunteerApi.reviewPlan(plan.plan_id, {
        status,
        version: plan.version,
        review_comment: status === "REJECTED" ? "담당 교사 반려" : null,
      });
      await load();
    } catch (err) {
      if (isOptimisticLockConflict(err)) {
        setError("다른 사용자가 먼저 심사했습니다. 목록을 새로고침합니다.");
        await load();
      } else {
        setError(err instanceof ApiError ? err.message : "사전 계획서 심사 중 오류가 발생했습니다.");
      }
    } finally {
      setBusyPlanId(null);
    }
  }

  const pendingCount = pendingRecords.length + pendingPlans.length;
  const caption =
    user?.name && user?.position && user?.grade && user?.class_no
      ? `${user.name} · ${user.position} ${user.grade}학년 ${user.class_no}반`
      : user?.name ?? undefined;

  return (
    <>
      <div className="flex flex-col gap-gutter-sm">
        <Breadcrumb items={[rootLabel, "봉사시간"]} />
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-md max-lg:w-full">
            <PageTitle mobileTitle="봉사시간 관리" mobileCaption={caption}>
              봉사시간
            </PageTitle>
            <SegmentedTabs
              label="봉사시간 관리 보기"
              size="lg"
              items={[
                { label: "학생별 누적" },
                { label: "신청 심사", count: String(pendingCount) },
                { label: isAdmin ? "승인 완료 정정·삭제" : "승인 완료 내역", count: String(approvedTotal) },
                { label: "직접 부여·징계 봉사", dialog: "volunteer-grant" },
              ]}
              onChange={(index) => {
                if (index === 0) setTab(0);
                else if (index === 1) setTab(1);
                else if (index === 2) setTab(2);
              }}
            />
          </div>
          <Button
            variant="primary"
            size="md"
            onClick={() => openGrant()}
            className="gap-gutter-xs max-lg:hidden"
          >
            <Icon name="group_add" className="text-[18px]" />
            봉사시간 일괄 부여
          </Button>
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

      {tab === 0 ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              {isHomeroom ? (
                <div
                  role="group"
                  aria-label="조회 범위"
                  className="inline-flex items-center p-0.5 rounded-sm lg:rounded-md bg-surface-container-high border border-outline-variant/40 shrink-0"
                >
                  {(
                    [
                      { value: "mine", label: "내 담당 반" },
                      { value: "all", label: "전체 학생" },
                    ] as const
                  ).map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={scope === option.value}
                      onClick={() => {
                        setScope(option.value);
                        if (option.value === "mine") {
                          setGradeFilter("");
                          setClassFilter("");
                        }
                      }}
                      className={cn(
                        "px-gutter-sm min-h-9 rounded-sm font-label text-label-md transition-colors duration-state-change whitespace-nowrap",
                        scope === option.value
                          ? "bg-surface-container-lowest text-primary"
                          : "text-on-surface-variant hover:text-on-surface",
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              ) : null}
              {scope === "all" ? (
                <>
                  <select
                    aria-label="학년 필터"
                    className="shrink-0 min-h-9 pl-gutter-sm pr-gutter-xl py-gutter-xs rounded-sm lg:rounded-md border border-outline-variant lg:border-outline-variant/50 bg-surface-container-lowest font-label text-label-md text-on-surface"
                    value={gradeFilter}
                    onChange={(event) => setGradeFilter(event.target.value)}
                  >
                    <option value="">전체 학년</option>
                    <option value="1">1학년</option>
                    <option value="2">2학년</option>
                    <option value="3">3학년</option>
                  </select>
                  <select
                    aria-label="반 필터"
                    className="shrink-0 min-h-9 pl-gutter-sm pr-gutter-xl py-gutter-xs rounded-sm lg:rounded-md border border-outline-variant lg:border-outline-variant/50 bg-surface-container-lowest font-label text-label-md text-on-surface"
                    value={classFilter}
                    onChange={(event) => setClassFilter(event.target.value)}
                  >
                    <option value="">전체 반</option>
                    {[1, 2, 3, 4].map((no) => (
                      <option key={no} value={String(no)}>
                        {no}반
                      </option>
                    ))}
                  </select>
                </>
              ) : null}
              <button
                type="button"
                aria-pressed={underGoalOnly}
                onClick={() => setUnderGoalOnly((value) => !value)}
                className={cn(
                  "inline-flex items-center gap-gutter-xs px-gutter-sm lg:px-gutter-md py-gutter-xs min-h-9 rounded-sm lg:rounded-md border font-label text-label-md lg:text-label-lg transition-colors duration-state-change whitespace-nowrap shrink-0",
                  underGoalOnly
                    ? "border-warning/40 bg-warning-container text-on-warning-container"
                    : "border-outline-variant lg:border-outline-variant/50 bg-surface-container-lowest text-on-surface hover:bg-surface-container",
                )}
              >
                <Icon
                  name="filter_list"
                  className="text-[16px] lg:text-[18px] text-primary lg:text-warning"
                />
                {goalHours}시간 미달만
              </button>
            </div>
            <div className="flex items-center gap-gutter-sm min-w-0">
              <span className="font-body text-body-sm lg:font-label lg:text-label-md text-on-surface-variant truncate">
                졸업 권장 기준 {goalHours}h
              </span>
              <span
                aria-live="polite"
                className="font-label text-label-md text-on-surface tabular-nums whitespace-nowrap max-lg:sr-only"
              >
                {loading ? "불러오는 중..." : `${visibleSummaries.length}명 표시`}
              </span>
            </div>
          </div>
          <Button
            variant="primary"
            size="md"
            onClick={() => openGrant()}
            className="w-full gap-gutter-xs rounded-sm! lg:hidden"
          >
            <Icon name="group_add" className="text-[18px]" />
            봉사시간 일괄 부여
          </Button>
          <section aria-label="학생별 누적 봉사시간">
            <div className="flex flex-col gap-gutter-sm lg:hidden">
              {loading ? (
                <EmptyCard>봉사시간 현황을 불러오는 중입니다...</EmptyCard>
              ) : visibleSummaries.length === 0 ? (
                <EmptyCard>조건에 맞는 학생이 없습니다.</EmptyCard>
              ) : (
                visibleSummaries.map((row) => {
                  const pending = pendingByStudent.get(row.student_id) ?? [];
                  const reached = row.cumulative_hours >= goalHours;
                  return (
                    <button
                      key={row.student_id}
                      type="button"
                      aria-haspopup="dialog"
                      onClick={() =>
                        pending.length > 0
                          ? openReview(
                              pending[0],
                              row.cumulative_hours,
                              `${row.name} ${row.student_number}`,
                            )
                          : openGrant([row.student_id])
                      }
                      className="w-full text-left rounded-md bg-surface-container-lowest border border-outline-variant/60 p-gutter-md flex flex-col gap-gutter-sm focus-visible:outline-2 outline-primary"
                    >
                      <span className="w-full flex items-start justify-between gap-gutter-sm">
                        <span className="flex flex-col min-w-0">
                          <span className="font-label text-label-lg text-on-surface">
                            {row.name} {row.student_number}
                          </span>
                          <span className="font-body text-body-sm text-on-surface-variant">
                            {row.cumulative_hours} / {goalHours}h
                            {pending.length > 0 ? ` · 대기 ${pending.length}건` : ""}
                          </span>
                        </span>
                        <Badge tone={reached ? "success" : "warning"} size="sm">
                          {reached ? "충족" : "미달"}
                        </Badge>
                      </span>
                      <ProgressBar
                        value={Math.min(row.cumulative_hours, goalHours)}
                        max={goalHours}
                        size="md"
                        barClassName={reached ? "bg-success" : "bg-warning"}
                      />
                    </button>
                  );
                })
              )}
            </div>
            <div className="bg-surface-container-lowest rounded-lg overflow-hidden max-lg:hidden">
              <table className="w-full border-collapse text-left">
                <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                  <tr>
                    {columns.map((column) => (
                      <th
                        key={column}
                        scope="col"
                        className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant whitespace-nowrap last:text-right"
                      >
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/30">
                  {loading ? (
                    <EmptyRow colSpan={columns.length}>
                      봉사시간 현황을 불러오는 중입니다...
                    </EmptyRow>
                  ) : visibleSummaries.length === 0 ? (
                    <EmptyRow colSpan={columns.length}>조건에 맞는 학생이 없습니다.</EmptyRow>
                  ) : (
                    visibleSummaries.map((row) => {
                      const pending = pendingByStudent.get(row.student_id) ?? [];
                      const waitingHours = pending.reduce((sum, r) => sum + getRecordHours(r), 0);
                      return (
                        <tr
                          key={row.student_id}
                          className="hover:bg-surface-container-low/40 transition-colors duration-state-change"
                        >
                          <td className={cellClass}>
                            <div className="flex items-center gap-gutter-sm">
                              <span className="font-body text-body-md font-medium text-on-surface">
                                {row.name}
                              </span>
                              <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                                {row.student_number}
                              </span>
                            </div>
                          </td>
                          <td className={cellClass}>
                            <span className="font-body text-body-md font-medium text-on-surface tabular-nums">
                              {row.cumulative_hours}h
                            </span>
                          </td>
                          <td className={cellClass}>
                            <div className="flex items-center gap-gutter-sm">
                              <WaveBar
                                id={String(row.student_id)}
                                name={row.name}
                                hours={row.cumulative_hours}
                                goal={goalHours}
                              />
                              <span
                                className={cn(
                                  "font-label text-label-md tabular-nums",
                                  row.cumulative_hours < goalHours
                                    ? "text-on-surface-variant"
                                    : "text-primary",
                                )}
                              >
                                {row.cumulative_hours} / {goalHours}h
                              </span>
                            </div>
                          </td>
                          <td className={cellClass}>
                            <span className="font-body text-body-md text-on-surface-variant tabular-nums">
                              {row.hours_needed > 0 ? `${row.hours_needed}h` : "충족"}
                            </span>
                          </td>
                          <td className={cellClass}>
                            {pending.length > 0 ? (
                              <Badge tone="warning" className="tabular-nums">
                                {pending.length}건 · {waitingHours}h
                              </Badge>
                            ) : (
                              <span className="font-body text-body-md text-on-surface-variant">
                                —
                              </span>
                            )}
                          </td>
                          <td className={cn(cellClass, "text-right")}>
                            {pending.length > 0 ? (
                              <Button
                                variant="tonal"
                                size="sm"
                                label="md"
                                onClick={() =>
                                  openReview(
                                    pending[0],
                                    row.cumulative_hours,
                                    `${row.name} ${row.student_number}`,
                                  )
                                }
                              >
                                이 학생 신청 심사
                              </Button>
                            ) : (
                              <Button
                                variant="secondary"
                                size="sm"
                                label="md"
                                onClick={() => openGrant([row.student_id])}
                              >
                                봉사시간 직접 부여
                              </Button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : tab === 1 ? (
        <div className="flex flex-col gap-gutter-md">
          <section aria-label="대기 중 봉사 실적" className="flex flex-col gap-gutter-sm">
            <h2 className="font-title text-title-md text-on-surface">
              대기 중 봉사 실적 ({pendingRecords.length}건)
            </h2>
            {pendingRecords.length === 0 ? (
              <EmptyCard>심사 대기 중인 봉사 실적이 없습니다.</EmptyCard>
            ) : (
              <div className="flex flex-col gap-gutter-sm">
                {pendingRecords.map((rec) => {
                  const id = getRecordId(rec);
                  const hours = getRecordHours(rec);
                  const label = studentNameById.get(rec.student_id) ?? `학생 #${rec.student_id}`;
                  const accumulated =
                    summaries.find((s) => s.student_id === rec.student_id)?.cumulative_hours ?? 0;
                  return (
                    <div
                      key={id}
                      className="rounded-md bg-surface-container-lowest border border-outline-variant/60 p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm"
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="font-title text-title-md text-on-surface">
                          {rec.title}
                        </span>
                        <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                          {label} · {rec.activity_date} · {rec.organization} · 신청 {hours}h
                        </span>
                      </div>
                      <Button
                        variant="tonal"
                        size="sm"
                        label="md"
                        onClick={() => openReview(rec, accumulated, label)}
                      >
                        심사하기
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
          <section aria-label="대기 중 사전 계획서" className="flex flex-col gap-gutter-sm">
            <h2 className="font-title text-title-md text-on-surface">
              대기 중 사전 계획서 ({pendingPlans.length}건)
            </h2>
            {pendingPlans.length === 0 ? (
              <EmptyCard>심사 대기 중인 사전 계획서가 없습니다.</EmptyCard>
            ) : (
              <div className="flex flex-col gap-gutter-sm">
                {pendingPlans.map((plan) => {
                  const label = studentNameById.get(plan.student_id) ?? `학생 #${plan.student_id}`;
                  const busy = busyPlanId === plan.plan_id;
                  return (
                    <div
                      key={plan.plan_id}
                      className="rounded-md bg-surface-container-lowest border border-outline-variant/60 p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm"
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="font-title text-title-md text-on-surface">
                          {plan.title}
                        </span>
                        <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                          {label} · {plan.start_date} ~ {plan.end_date} · {plan.organization} · 예정{" "}
                          {getPlanHours(plan)}h
                        </span>
                      </div>
                      <div className="flex items-center gap-gutter-xs">
                        <Button
                          variant="secondary"
                          size="sm"
                          label="md"
                          disabled={busy}
                          onClick={() => void handleReviewPlan(plan, "REJECTED")}
                        >
                          반려
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          label="md"
                          disabled={busy}
                          onClick={() => void handleReviewPlan(plan, "APPROVED")}
                        >
                          승인
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      ) : (
        <section aria-label="승인 완료 봉사 실적 관리" className="flex flex-col gap-gutter-sm">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md text-on-surface">
              승인 완료 봉사 실적 ({approvedSearch.trim() ? `${visibleApprovedRecords.length} / ` : ""}
              {approvedTotal}건)
            </h2>
            <input
              type="search"
              aria-label="승인 완료 실적 검색"
              value={approvedSearch}
              onChange={(event) => setApprovedSearch(event.target.value)}
              placeholder="현재 페이지 내 학생, 활동명, 기관, 날짜 검색"
              className="w-full sm:w-80 min-h-9 px-gutter-md py-gutter-xs rounded-sm lg:rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          {loading ? (
            <EmptyCard>승인 완료 봉사 실적을 불러오는 중입니다...</EmptyCard>
          ) : visibleApprovedRecords.length === 0 ? (
            <EmptyCard>조건에 맞는 승인 완료 봉사 실적이 없습니다.</EmptyCard>
          ) : (
            <div className="flex flex-col gap-gutter-sm">
              {visibleApprovedRecords.map((rec) => {
                const id = getRecordId(rec);
                const label = studentNameById.get(rec.student_id) ?? `학생 #${rec.student_id}`;
                const applied = getRecordHours(rec);
                const approved = getApprovedHours(rec);
                const busy = busyRecordId === id;
                const sourceLabel = getSourceLabel(rec.source);
                return (
                  <div
                    key={id}
                    className="rounded-md bg-surface-container-lowest border border-outline-variant/60 p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm"
                  >
                    <div className="flex flex-col gap-gutter-xs min-w-0">
                      <div className="flex flex-wrap items-center gap-gutter-xs">
                        <span className="font-title text-title-md text-on-surface">
                          {rec.title}
                        </span>
                        <Badge tone="success" size="sm">
                          승인 완료 · {approved}h
                        </Badge>
                        {sourceLabel ? (
                          <Badge tone="info" size="sm">
                            {sourceLabel}
                          </Badge>
                        ) : null}
                        {rec.is_disciplinary ? (
                          <Badge tone="warning" size="sm">
                            징계 봉사
                          </Badge>
                        ) : null}
                      </div>
                      <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                        {label} · {rec.activity_date} · {rec.organization} · 신청 {applied}h / 인정{" "}
                        {approved}h
                      </span>
                      {rec.review_comment ? (
                        <span className="font-body text-body-sm text-on-surface-variant">
                          사유: {rec.review_comment}
                        </span>
                      ) : null}
                    </div>
                    {isAdmin ? (
                      <div className="flex items-center gap-gutter-xs shrink-0">
                        <Button
                          variant="secondary"
                          size="sm"
                          label="md"
                          disabled={busy}
                          onClick={() => openEdit(rec, label)}
                        >
                          정정
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          label="md"
                          disabled={busy}
                          onClick={() => void handleDeleteApprovedRecord(rec, label)}
                        >
                          {busy ? "삭제 중..." : "삭제"}
                        </Button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
          {approvedTotal > APPROVED_PAGE_SIZE ? (
            <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
              <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                {approvedPage} / {Math.ceil(approvedTotal / APPROVED_PAGE_SIZE)} 페이지 (전체{" "}
                {approvedTotal}건)
              </span>
              <Button
                variant="secondary"
                size="sm"
                label="md"
                disabled={loading || approvedPage <= 1}
                onClick={() => setApprovedPage((p) => Math.max(1, p - 1))}
              >
                이전
              </Button>
              <Button
                variant="secondary"
                size="sm"
                label="md"
                disabled={loading || approvedPage >= Math.ceil(approvedTotal / APPROVED_PAGE_SIZE)}
                onClick={() => setApprovedPage((p) => p + 1)}
              >
                다음
              </Button>
            </div>
          ) : null}
        </section>
      )}
    </>
  );
}

const WAVE_WIDTH = 120;
const wavePath = `M0 7 Q 5 2, 10 7${Array.from({ length: 11 }, (_, index) => ` T ${(index + 2) * 10} 7`).join("")}`;

function WaveBar({
  id,
  name,
  hours,
  goal,
}: {
  id: string;
  name: string;
  hours: number;
  goal: number;
}) {
  const filled = Math.min(hours, goal);
  const clipId = `wave-clip-${id}`;
  const line = {
    d: wavePath,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 3.2,
    strokeLinecap: "round",
  } as const;

  return (
    <div
      role="progressbar"
      aria-valuenow={filled}
      aria-valuemin={0}
      aria-valuemax={goal}
      aria-label={`${name} 봉사시간 ${hours} / ${goal}시간`}
      className="w-28 h-3.5 flex items-center overflow-hidden shrink-0"
    >
      <svg
        viewBox={`0 0 ${WAVE_WIDTH} 14`}
        preserveAspectRatio="none"
        className="w-28 h-3.5"
        aria-hidden="true"
      >
        <defs>
          <clipPath id={clipId}>
            <rect x="0" y="0" width={Math.round((filled / goal) * WAVE_WIDTH)} height="14" />
          </clipPath>
        </defs>
        <path {...line} className="text-surface-container-highest" />
        <path
          {...line}
          clipPath={`url(#${clipId})`}
          className={hours < goal ? "text-warning" : "text-primary"}
        />
      </svg>
    </div>
  );
}

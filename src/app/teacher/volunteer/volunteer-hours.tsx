"use client";

import { useState } from "react";
import { formatHours, formatKstDate } from "@/lib/certification";
import { ErrorNotice } from "@/components/ui/error-notice";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";
import {
  appliedHours,
  planHours,
  planPeriod,
  recordId,
} from "@/app/student/volunteer/volunteer-activity";
import { useDialog } from "@/components/dialogs/dialog-provider";
import type { VolunteerGrantData } from "@/components/dialogs/volunteer-grant-dialog";
import type { VolunteerReviewData } from "@/components/dialogs/volunteer-review-dialog";
import { PageTitle } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { EmptyCard } from "@/components/ui/list-card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { EmptyRow } from "@/components/ui/table-rows";
import { fetchAllPages, useAcademicYear, useAuth, volunteerApi } from "@/lib/api";
import { goalForGrade, type VolunteerSummaryRow } from "@/lib/api/endpoints/volunteer";
import { cn } from "@/lib/cn";
import { useDataChanged } from "@/lib/data-events";
import { DoneNotice } from "../form-parts";
import { GradeClassFilter, useGradeClassFilter } from "../students/class-filter";
import { useStudentDirectory } from "../students/use-student-directory";
import { ApprovedRecords } from "./approved-records";

type ReviewTarget = VolunteerReviewData["target"];

const cellClass = "px-gutter-md py-gutter-sm whitespace-nowrap";
const headClass = cn(cellClass, "font-label text-label-md text-on-surface-variant");

/** 반은 화면에서 고르므로 담임도 전교생을 받는다. scope를 빼면 서버가 담당 학생만 줄 수 있다. */
function loadSummaries(year: number) {
  return fetchAllPages(
    async (page, size) => (await volunteerApi.summary({ year, scope: "all", page, size })).data,
    { key: (row) => row.student_id },
  );
}

/** 심사를 기다리는 실적과 계획서. 먼저 활동한 것부터 */
async function loadPending(year: number) {
  const [records, plans] = await Promise.all([
    fetchAllPages(
      async (page, size) =>
        (await volunteerApi.listRecords({ year, status: "SUBMITTED", scope: "all", page, size }))
          .data,
      { key: recordId },
    ),
    fetchAllPages(
      async (page, size) =>
        (await volunteerApi.listPlans({ year, status: "SUBMITTED", scope: "all", page, size }))
          .data,
      { key: (plan) => plan.plan_id },
    ),
  ]);
  return {
    records: records.items.sort((a, b) => a.activity_date.localeCompare(b.activity_date)),
    plans: plans.items.sort((a, b) => a.start_date.localeCompare(b.start_date)),
    truncated: records.truncated || plans.truncated,
  };
}

/** 교사와 관리자가 함께 쓰는 봉사시간 화면 */
export function VolunteerHours() {
  const { user } = useAuth();
  const { year } = useAcademicYear();
  const { open } = useDialog();

  const directory = useStudentDirectory();
  const classFilter = useGradeClassFilter(directory.students);
  const summary = useKeyedLoad(`volunteer-summary:${year}`, () => loadSummaries(year));
  const pending = useKeyedLoad(`volunteer-pending:${year}`, () => loadPending(year));
  const criteria = useKeyedLoad(`volunteer-criteria:${year}`, () =>
    volunteerApi.getCriteria({ year }),
  );
  useDataChanged("volunteer", () => {
    summary.reload();
    pending.reload();
    criteria.reload();
  });

  const [tab, setTab] = useState(0);
  const [unmetOnly, setUnmetOnly] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const goalSummary = (() => {
    const c = criteria.data;
    if (!c) return null;
    const g1 = goalForGrade(c, 1);
    const g2 = goalForGrade(c, 2);
    const g3 = goalForGrade(c, 3);
    if (g1 && g2 && g3 && (g1 !== g2 || g2 !== g3)) {
      return `목표 1학년 ${g1}h · 2학년 ${g2}h · 3학년 ${g3}h`;
    }
    return c.graduation_goal_hours ? `졸업 목표 ${c.graduation_goal_hours}시간` : null;
  })();
  const records = pending.data?.records ?? [];
  const plans = pending.data?.plans ?? [];
  const pendingCount = records.length + plans.length;
  const showPendingTab = pendingCount > 0;
  const tabItems = showPendingTab
    ? [
        { label: "학생별 누적" },
        { label: "승인 내역" },
        { label: "신청 심사", count: String(pendingCount) },
      ]
    : [{ label: "학생별 누적" }, { label: "승인 내역" }];
  const activeTab = !showPendingTab && tab === 2 ? 0 : tab;
  const rows = (summary.data?.items ?? [])
    .filter(
      (row) =>
        classFilter.matches(directory.byId?.get(row.student_id)) &&
        (!unmetOnly || !row.is_satisfied),
    )
    .sort((a, b) => a.student_number - b.student_number || a.student_id - b.student_id);
  const isLoading = summary.isLoading || directory.isLoading;
  const emptyText = isLoading
    ? "봉사시간을 불러오는 중..."
    : !summary.data
      ? "봉사시간을 다시 불러오면 여기에 나타납니다."
      : unmetOnly
        ? "목표를 채우지 못한 학생이 없습니다."
        : "이 학년도에 등록된 학생이 없습니다.";

  const targetsOf = (studentId: number): ReviewTarget[] => [
    ...records
      .filter((record) => record.student_id === studentId)
      .map((record) => ({ kind: "record" as const, record })),
    ...plans
      .filter((plan) => plan.student_id === studentId)
      .map((plan) => ({ kind: "plan" as const, plan })),
  ];

  function openGrant(data: VolunteerGrantData) {
    setNotice(null);
    open("volunteer-grant", { data });
  }

  function openReview(target: ReviewTarget) {
    const studentId = target.kind === "record" ? target.record.student_id : target.plan.student_id;
    const data: VolunteerReviewData = {
      target,
      student: directory.labelOf(studentId),
      accumulated:
        summary.data?.items.find((row) => row.student_id === studentId)?.cumulative_hours ?? null,
      onDone: setNotice,
    };
    open("volunteer-review", { data });
  }

  /** 신청이 있으면 먼저 활동한 것부터 심사하고, 없으면 시간을 부여한다. */
  function rowAction(row: VolunteerSummaryRow, targets: ReviewTarget[]) {
    const isReview = targets.length > 0;
    return (
      <Button
        variant={isReview ? "tonal" : "secondary"}
        size="compact"
        label="md"
        aria-label={`${isReview ? "신청 심사" : "시간 부여"}, ${row.name}`}
        onClick={() =>
          isReview
            ? openReview(targets[0])
            : openGrant({
                students: [
                  {
                    student_id: row.student_id,
                    name: row.name,
                    code: String(row.student_number),
                  },
                ],
              })
        }
      >
        {isReview ? "신청 심사" : "시간 부여"}
      </Button>
    );
  }

  const canImportVolunteer =
    user?.role === "admin" ||
    (user?.role === "teacher" &&
      (user.position === "정담임" ||
        user.position === "부담임" ||
        Boolean(user.delegated_permissions?.includes("EXCEL_UPLOAD"))));

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <PageTitle>{user?.role === "admin" ? "봉사시간 관리" : "봉사시간"}</PageTitle>
        <div className="flex flex-wrap items-center gap-gutter-sm max-lg:w-full max-lg:*:flex-1">
          {canImportVolunteer ? (
            <Button
              variant="secondary"
              size="compact"
              onClick={() => open("volunteer-import")}
              className="gap-gutter-xs"
            >
              <Icon name="upload_file" className="text-[18px]" />
              봉사시간 일괄 등록
            </Button>
          ) : null}
          <Button
            variant="secondary"
            size="compact"
            onClick={() => openGrant({ kind: "discipline" })}
          >
            징계 봉사 등록
          </Button>
          <Button size="compact" onClick={() => openGrant({})} className="gap-gutter-xs">
            <Icon name="group_add" className="text-[18px]" />
            봉사시간 부여
          </Button>
        </div>
      </div>
      <SegmentedTabs
        label="봉사시간 보기"
        className="self-start"
        mobile="fill"
        items={tabItems}
        onChange={setTab}
      />

      {notice ? <DoneNotice message={notice} onClose={() => setNotice(null)} /> : null}
      {pending.error ? (
        <ErrorNotice onRetry={pending.reload}>{`심사를 기다리는 신청을 불러오지 못했습니다. ${pending.error}`}</ErrorNotice>
      ) : null}
      {directory.error ? (
        <ErrorNotice onRetry={directory.reload}>{`학생 명단을 불러오지 못했습니다. ${directory.error}`}</ErrorNotice>
      ) : null}
      {summary.data?.truncated || pending.data?.truncated ? (
        <p role="note" className="font-body text-body-sm text-on-surface-variant">
          자료가 너무 많아 일부만 불러왔습니다. 보이지 않는 학생이나 신청이 있을 수 있습니다.
        </p>
      ) : null}

      {activeTab === 0 ? (
        <>
          {summary.error ? <ErrorNotice onRetry={summary.reload}>{summary.error}</ErrorNotice> : null}
          {criteria.error ? (
            <ErrorNotice onRetry={criteria.reload}>{`목표 시간을 불러오지 못했습니다. ${criteria.error}`}</ErrorNotice>
          ) : null}
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <GradeClassFilter filter={classFilter} />
            <Button
              variant="secondary"
              size="compact"
              label="md"
              aria-pressed={unmetOnly}
              onClick={() => setUnmetOnly((value) => !value)}
              className="gap-gutter-xs aria-pressed:border-primary/40 aria-pressed:bg-primary-soft aria-pressed:text-primary"
            >
              <Icon name={unmetOnly ? "check" : "filter_list"} className="text-[16px]" />
              목표 미달만
            </Button>
            {summary.data && !isLoading ? (
              <span
                aria-live="polite"
                className="font-label text-label-md text-on-surface-variant tabular-nums"
              >
                {rows.length}명{goalSummary ? ` · ${goalSummary}` : ""}
              </span>
            ) : null}
          </div>
          <section aria-label="학생별 누적 봉사시간">
            <ul className="flex flex-col gap-gutter-sm lg:hidden">
              {rows.length === 0 ? (
                <li>
                  <EmptyCard>{emptyText}</EmptyCard>
                </li>
              ) : null}
              {rows.map((row) => {
                const targets = targetsOf(row.student_id);
                const rowGoal = goalForGrade(
                  criteria.data,
                  directory.byId?.get(row.student_id)?.grade ?? Math.floor(row.student_number / 1000),
                );
                return (
                  <li
                    key={row.student_id}
                    className="rounded-md bg-surface-container-lowest border border-outline-variant/60 p-gutter-md flex flex-col gap-gutter-sm"
                  >
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <div className="flex flex-col min-w-0">
                        <span className="font-title text-title-md text-on-surface tabular-nums">
                          {row.name} {row.student_number}
                        </span>
                        <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                          {rowGoal
                            ? `${row.cumulative_hours} / ${rowGoal}시간`
                            : formatHours(row.cumulative_hours)}
                          {targets.length > 0 ? ` · 심사 대기 ${targets.length}건` : ""}
                        </span>
                      </div>
                      {rowAction(row, targets)}
                    </div>
                    {rowGoal ? (
                      <ProgressBar
                        value={row.cumulative_hours}
                        max={rowGoal}
                        size="md"
                        barClassName={row.is_satisfied ? "bg-success" : "bg-warning"}
                      />
                    ) : null}
                  </li>
                );
              })}
            </ul>
            <div className="bg-surface-container-lowest rounded-lg overflow-x-auto max-lg:hidden">
              <table className="w-full border-collapse text-left">
                <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                  <tr>
                    <th scope="col" className={headClass}>
                      학생
                    </th>
                    <th scope="col" className={headClass}>
                      봉사시간
                    </th>
                    <th scope="col" className={headClass}>
                      남은 시간
                    </th>
                    <th scope="col" className={headClass}>
                      심사 대기
                    </th>
                    <th scope="col" className={headClass}>
                      <span className="sr-only">작업</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/30">
                  {rows.length === 0 ? <EmptyRow colSpan={5}>{emptyText}</EmptyRow> : null}
                  {rows.map((row) => {
                    const targets = targetsOf(row.student_id);
                    const rowGoal = goalForGrade(
                      criteria.data,
                      directory.byId?.get(row.student_id)?.grade ?? Math.floor(row.student_number / 1000),
                    );
                    return (
                      <tr key={row.student_id}>
                        <td className={cellClass}>
                          <span className="font-title text-title-md text-on-surface">
                            {row.name}
                          </span>{" "}
                          <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                            {row.student_number}
                          </span>
                        </td>
                        <td className={cellClass}>
                          <div className="flex items-center gap-gutter-sm">
                            {rowGoal ? (
                              <WaveBar
                                id={String(row.student_id)}
                                hours={row.cumulative_hours}
                                goal={rowGoal}
                              />
                            ) : null}
                            <span className="font-label text-label-md text-on-surface tabular-nums">
                              {rowGoal
                                ? `${row.cumulative_hours} / ${rowGoal}시간`
                                : formatHours(row.cumulative_hours)}
                            </span>
                          </div>
                        </td>
                        <td className={cellClass}>
                          {row.is_satisfied ? (
                            <Badge tone="success">목표 달성</Badge>
                          ) : (
                            <span className="font-body text-body-md text-on-surface tabular-nums">
                              {formatHours(row.hours_needed)}
                            </span>
                          )}
                        </td>
                        <td className={cellClass}>
                          {!pending.data ? (
                            <span className="font-body text-body-md text-on-surface-variant">
                              —
                            </span>
                          ) : targets.length > 0 ? (
                            <Badge tone="warning" className="tabular-nums">
                              {targets.length}건
                            </Badge>
                          ) : (
                            <span className="font-body text-body-md text-on-surface-variant">
                              없음
                            </span>
                          )}
                        </td>
                        <td className={cn(cellClass, "text-right")}>{rowAction(row, targets)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : activeTab === 1 ? (
        <ApprovedRecords directory={directory} classFilter={classFilter} onDone={setNotice} />
      ) : pending.isLoading ? (
        <p role="status" className="font-body text-body-md text-on-surface-variant">
          신청 목록을 불러오는 중...
        </p>
      ) : pending.data ? (
        <div className="flex flex-col gap-gutter-lg">
          <PendingSection
            title={`봉사 실적 ${records.length}건`}
            emptyText="심사를 기다리는 봉사 실적이 없습니다."
            items={records.map((record) => ({
              key: recordId(record),
              title: record.title,
              caption: `${directory.labelOf(record.student_id)} · ${formatKstDate(record.activity_date)} · ${record.organization} · 신청 ${formatHours(appliedHours(record))}`,
              onReview: () => openReview({ kind: "record", record }),
            }))}
          />
          <PendingSection
            title={`봉사 계획서 ${plans.length}건`}
            emptyText="심사를 기다리는 봉사 계획서가 없습니다."
            items={plans.map((plan) => ({
              key: plan.plan_id,
              title: plan.title,
              caption: `${directory.labelOf(plan.student_id)} · ${planPeriod(plan)} · ${plan.organization} · 예정 ${formatHours(planHours(plan))}`,
              onReview: () => openReview({ kind: "plan", plan }),
            }))}
          />
        </div>
      ) : null}
    </>
  );
}

type PendingSectionProps = {
  title: string;
  emptyText: string;
  items: Array<{ key: number; title: string; caption: string; onReview: () => void }>;
};

function PendingSection({ title, emptyText, items }: PendingSectionProps) {
  return (
    <section className="flex flex-col gap-gutter-sm">
      <h2 className="font-title text-title-md text-on-surface tabular-nums">{title}</h2>
      {items.length === 0 ? (
        <EmptyCard>{emptyText}</EmptyCard>
      ) : (
        <ul className="flex flex-col gap-gutter-sm">
          {items.map((item) => (
            <li
              key={item.key}
              className="rounded-md bg-surface-container-lowest border border-outline-variant/60 p-gutter-md flex items-center justify-between gap-gutter-md"
            >
              <div className="flex flex-col min-w-0">
                <span className="font-title text-title-md text-on-surface">{item.title}</span>
                <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                  {item.caption}
                </span>
              </div>
              <Button
                variant="tonal"
                size="compact"
                label="md"
                aria-label={`심사, ${item.title}`}
                onClick={item.onReview}
                className="shrink-0"
              >
                심사
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const WAVE_WIDTH = 120;
const wavePath = `M0 7 Q 5 2, 10 7${Array.from({ length: 11 }, (_, index) => ` T ${(index + 2) * 10} 7`).join("")}`;

/** 옆에 같은 값이 글자로 있어 스크린 리더에는 읽히지 않는다. goal은 0보다 크다. */
function WaveBar({ id, hours, goal }: { id: string; hours: number; goal: number }) {
  const filled = Math.min(Math.max(hours, 0), goal);
  const clipId = `wave-clip-${id}`;
  const line = {
    d: wavePath,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 3.2,
    strokeLinecap: "round",
  } as const;

  return (
    <svg
      viewBox={`0 0 ${WAVE_WIDTH} 14`}
      preserveAspectRatio="none"
      className="w-28 h-3.5 shrink-0"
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
  );
}

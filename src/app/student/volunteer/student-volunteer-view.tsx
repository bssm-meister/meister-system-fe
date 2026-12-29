"use client";

import { useState } from "react";
import type { DeleteConfirmData } from "@/components/dialogs/delete-confirm-dialog";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { PageMain, PageTitle } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { EmptyCard } from "@/components/ui/list-card";
import { EmptyRow } from "@/components/ui/table-rows";
import {
  ApiError,
  downloadWithTicket,
  fetchAllPages,
  isTransientError,
  useAcademicYear,
  volunteerApi,
} from "@/lib/api";
import type {
  VolunteerCriteriaView,
  VolunteerPlanView,
  VolunteerRecordView,
  VolunteerStats,
} from "@/lib/api/endpoints/volunteer";
import { cn } from "@/lib/cn";
import { notifyDataChanged, useDataChanged } from "@/lib/data-events";
import { formatHours, formatKstDate } from "@/lib/certification";
import { ErrorNotice } from "@/components/ui/error-notice";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";
import {
  appliedHours,
  isPending,
  planHours,
  planPeriod,
  recordHoursLabel,
  recordId,
  recordPlace,
  recordSource,
  volunteerStatus,
} from "./volunteer-activity";
import { VolunteerEditDialog, type VolunteerEditTarget } from "./volunteer-edit-dialog";
import { WaveProgress } from "./wave-progress";

const columns: Array<{ caption: string; className?: string }> = [
  { caption: "활동", className: "w-full" },
  { caption: "장소·기관" },
  { caption: "활동일" },
  { caption: "시간", className: "text-right" },
  { caption: "상태" },
];

export function StudentVolunteerView() {
  const { year } = useAcademicYear();
  const { open } = useDialog();
  const [editing, setEditing] = useState<VolunteerEditTarget | null>(null);

  const stats = useKeyedLoad("me", () => volunteerApi.myStats());
  const criteria = useKeyedLoad(String(year), () => volunteerApi.getCriteria({ year }));
  const records = useKeyedLoad(String(year), async () => {
    const result = await fetchAllPages(
      async (page, size) => (await volunteerApi.listRecords({ year, page, size })).data,
      { key: recordId },
    );
    return {
      ...result,
      items: result.items.sort((a, b) => b.activity_date.localeCompare(a.activity_date)),
    };
  });
  const plans = useKeyedLoad(String(year), async () => {
    const result = await fetchAllPages(
      async (page, size) => (await volunteerApi.listPlans({ year, page, size })).data,
      { key: (plan) => plan.plan_id },
    );
    return {
      ...result,
      items: result.items.sort((a, b) => b.start_date.localeCompare(a.start_date)),
    };
  });
  useDataChanged("volunteer", () => {
    stats.reload();
    records.reload();
    plans.reload();
  });

  function confirmRemove(title: string, kind: string, remove: () => Promise<unknown>) {
    const data: DeleteConfirmData = {
      title: `${kind}을 삭제할까요?`,
      target: title,
      description: `‘${title}’ ${kind}을 삭제합니다. 다시 승인을 받으려면 새로 신청해야 합니다.`,
    };
    open("delete-confirm", {
      data,
      onSubmit: async () => {
        try {
          await remove();
        } catch (err) {
          // 그 사이 승인되었거나 이미 지워졌으면 뒤의 목록도 최신으로 바꾼다.
          if (!isTransientError(err)) notifyDataChanged("volunteer");
          throw err;
        }
        notifyDataChanged("volunteer");
      },
    });
  }

  const recordActions = {
    onEdit: (record: VolunteerRecordView) => setEditing({ kind: "record", record }),
    onRemove: (record: VolunteerRecordView) =>
      confirmRemove(record.title, "봉사활동 신청", () =>
        volunteerApi.deleteRecord(recordId(record), record.version),
      ),
  };
  const items = records.data?.items ?? [];
  const pendingHours = items
    .filter((record) => isPending(record.status))
    .reduce((sum, record) => sum + (appliedHours(record) ?? 0), 0);
  const emptyMessage = `${year}학년도 봉사활동 내역이 없습니다. ‘봉사활동 신청’에서 활동한 내용을 올려 주세요.`;

  return (
    <PageMain>
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <PageTitle>봉사시간</PageTitle>
        <div className="max-lg:w-full max-lg:grid max-lg:grid-cols-2 lg:flex lg:items-center gap-gutter-sm shrink-0">
          <Button
            variant="secondary"
            size="cta"
            onClick={() => open("volunteer-apply", { data: { mode: "plan" } })}
            className="max-lg:px-gutter-sm"
          >
            사전 계획서 신청
          </Button>
          <Button
            size="cta"
            onClick={() => open("volunteer-apply", { data: { mode: "record" } })}
            className="max-lg:order-first max-lg:px-gutter-sm gap-gutter-xs"
          >
            <Icon name="add" className="text-[18px]" />
            봉사활동 신청
          </Button>
        </div>
      </div>
      {stats.error ? <ErrorNotice onRetry={stats.reload}>{stats.error}</ErrorNotice> : null}
      {stats.data ? (
        <HoursSummary stats={stats.data} criteria={criteria.data} />
      ) : stats.isLoading ? (
        <EmptyCard>누적 봉사시간을 불러오는 중입니다...</EmptyCard>
      ) : null}
      <section aria-labelledby="vol-records" className="flex flex-col gap-gutter-sm">
        <div className="flex flex-wrap items-baseline justify-between gap-x-gutter-md gap-y-gutter-xs">
          <h2
            id="vol-records"
            className="font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface"
          >
            {year}학년도 봉사활동
          </h2>
          {items.length > 0 ? (
            <span className="font-label text-label-md text-on-surface-variant tabular-nums">
              {records.data?.truncated ? `${items.length}건만 표시` : `${items.length}건`}
              {pendingHours > 0 ? ` · 승인 대기 ${formatHours(pendingHours)}` : ""}
            </span>
          ) : null}
        </div>
        {records.error ? <ErrorNotice onRetry={records.reload}>{records.error}</ErrorNotice> : null}
        {records.data || records.isLoading ? (
          <>
            <div className="flex flex-col gap-gutter-sm lg:hidden">
              {records.isLoading ? (
                <EmptyCard>봉사활동 내역을 불러오는 중입니다...</EmptyCard>
              ) : items.length === 0 ? (
                <EmptyCard>{emptyMessage}</EmptyCard>
              ) : (
                items.map((record) => (
                  <ActivityCard
                    key={recordId(record)}
                    title={record.title}
                    captions={[
                      `${formatKstDate(record.activity_date)} · ${recordHoursLabel(record)}`,
                      recordPlace(record),
                    ]}
                    note={<RecordNotes record={record} />}
                    status={record.status}
                    actions={<RecordActions record={record} {...recordActions} />}
                  />
                ))
              )}
            </div>
            <div className="bg-surface-container-lowest rounded-lg overflow-x-auto max-lg:hidden">
              <table className="w-full border-collapse text-left">
                <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                  <tr>
                    {columns.map((item) => (
                      <th
                        key={item.caption}
                        scope="col"
                        className={cn(
                          "px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant whitespace-nowrap",
                          item.className,
                        )}
                      >
                        {item.caption}
                      </th>
                    ))}
                    <th scope="col">
                      <span className="sr-only">할 일</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/30">
                  {records.isLoading ? (
                    <EmptyRow colSpan={6}>봉사활동 내역을 불러오는 중입니다...</EmptyRow>
                  ) : items.length === 0 ? (
                    <EmptyRow colSpan={6}>{emptyMessage}</EmptyRow>
                  ) : (
                    items.map((record) => {
                      const status = volunteerStatus(record.status);
                      return (
                        <tr key={recordId(record)}>
                          <td className="px-gutter-md py-gutter-sm">
                            <div className="font-title text-title-md text-on-surface">
                              {record.title}
                            </div>
                            <RecordNotes record={record} />
                          </td>
                          <td className="px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                            {recordPlace(record)}
                          </td>
                          <td className="px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap">
                            {formatKstDate(record.activity_date)}
                          </td>
                          <td className="px-gutter-md py-gutter-sm font-title text-title-md text-on-surface text-right tabular-nums whitespace-nowrap">
                            {recordHoursLabel(record)}
                          </td>
                          <td className="px-gutter-md py-gutter-sm whitespace-nowrap">
                            <Badge tone={status.tone}>{status.label}</Badge>
                          </td>
                          <td className="pr-gutter-sm py-gutter-sm">
                            <div className="flex items-center justify-end">
                              <RecordActions record={record} {...recordActions} />
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </>
        ) : null}
      </section>
      <section aria-labelledby="vol-plans" className="flex flex-col gap-gutter-sm">
        <h2
          id="vol-plans"
          className="font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface"
        >
          사전 계획서
        </h2>
        {plans.error ? <ErrorNotice onRetry={plans.reload}>{plans.error}</ErrorNotice> : null}
        {plans.isLoading ? <EmptyCard>사전 계획서를 불러오는 중입니다...</EmptyCard> : null}
        {plans.data?.items.length === 0 ? (
          <EmptyCard>
            {year}학년도에 낸 사전 계획서가 없습니다. 1365·VMS 확인번호가 없는 봉사활동은 시작하기
            전에 계획서를 내 주세요.
          </EmptyCard>
        ) : null}
        {plans.data?.items.map((plan) => (
          <ActivityCard
            key={plan.plan_id}
            title={plan.title}
            captions={[
              `${planPeriod(plan)} · 예정 ${formatHours(planHours(plan))}`,
              plan.organization,
            ]}
            note={<RejectReason item={plan} />}
            status={plan.status}
            actions={
              isPending(plan.status) ? (
                <PendingActions
                  title={plan.title}
                  onEdit={() => setEditing({ kind: "plan", plan })}
                  onRemove={() =>
                    confirmRemove(plan.title, "사전 계획서 신청", () =>
                      volunteerApi.deletePlan(plan.plan_id, plan.version),
                    )
                  }
                />
              ) : null
            }
          />
        ))}
      </section>
      {editing ? <VolunteerEditDialog target={editing} onClose={() => setEditing(null)} /> : null}
    </PageMain>
  );
}

/** 입학 후 인정받은 시간과 졸업까지 남은 시간. 목표를 받지 못하면 인정받은 시간만 보인다. */
function HoursSummary({
  stats,
  criteria,
}: {
  stats: VolunteerStats;
  criteria: VolunteerCriteriaView | null;
}) {
  const hours = stats.cumulative_hours;
  const goal = stats.goal_hours || criteria?.graduation_goal_hours || 0;
  const assistantCap = criteria?.assistant_semester_cap_hours;

  return (
    <Card aria-labelledby="vol-total" className="gap-gutter-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-x-gutter-md gap-y-gutter-xs">
        <h2 id="vol-total" className="font-title text-title-md lg:text-title-lg text-on-surface">
          누적 봉사시간
        </h2>
        <p className="font-headline text-headline-md text-primary tabular-nums whitespace-nowrap">
          {goal > 0 ? `${formatHours(hours)} / ${formatHours(goal)}` : formatHours(hours)}
        </p>
      </div>
      {goal > 0 ? (
        <>
          <WaveProgress
            value={Math.min(hours, goal)}
            max={goal}
            label={`누적 봉사시간 ${formatHours(hours)}, 졸업 기준 ${formatHours(goal)}`}
          />
          <p className="font-body text-body-md text-on-surface tabular-nums">
            {hours >= goal
              ? "졸업 기준 봉사시간을 채웠습니다."
              : `졸업 기준까지 ${formatHours(goal - hours)} 남았습니다.`}
          </p>
        </>
      ) : null}
      <p className="font-body text-body-sm text-on-surface-variant tabular-nums text-pretty">
        이번 학기 교내 도우미 {formatHours(stats.semester_assistant_hours)}
        {assistantCap ? ` (한 학기 ${formatHours(assistantCap)}까지 인정)` : ""}
        {stats.disciplinary_hours > 0
          ? ` · 징계 봉사 ${formatHours(stats.disciplinary_hours)}은 누적 시간에 들어가지 않습니다.`
          : ""}
      </p>
    </Card>
  );
}

function RejectReason({ item }: { item: VolunteerRecordView | VolunteerPlanView }) {
  if (item.status !== "REJECTED" || !item.review_comment) return null;
  return (
    <p className="font-body text-body-sm text-error text-pretty">
      반려 사유: {item.review_comment}
    </p>
  );
}

function RecordNotes({ record }: { record: VolunteerRecordView }) {
  const source = recordSource(record);
  const note = [source, record.is_disciplinary ? "징계 봉사 · 누적 시간에서 제외" : null]
    .filter(Boolean)
    .join(" · ");
  return (
    <>
      {note ? <p className="font-body text-body-sm text-on-surface-variant">{note}</p> : null}
      <RejectReason item={record} />
    </>
  );
}

type ActivityCardProps = {
  title: string;
  captions: string[];
  note: React.ReactNode;
  status: string;
  actions: React.ReactNode;
};

function ActivityCard({ title, captions, note, status, actions }: ActivityCardProps) {
  const { label, tone } = volunteerStatus(status);
  return (
    <div className="rounded-md bg-surface-container-lowest max-lg:border border-outline-variant/60 px-gutter-md py-gutter-sm flex max-lg:flex-col lg:items-center gap-gutter-xs lg:gap-gutter-md">
      <div className="flex-1 flex items-start lg:items-center justify-between gap-gutter-sm">
        <div className="min-w-0">
          <p className="font-title text-title-md text-on-surface">{title}</p>
          {captions.filter(Boolean).map((caption) => (
            <p
              key={caption}
              className="font-body text-body-sm text-on-surface-variant tabular-nums"
            >
              {caption}
            </p>
          ))}
          {note}
        </div>
        <Badge tone={tone} size="sm" className="shrink-0">
          {label}
        </Badge>
      </div>
      <div className="flex items-center justify-end empty:hidden">{actions}</div>
    </div>
  );
}

function PendingActions({
  title,
  onEdit,
  onRemove,
}: {
  title: string;
  onEdit: () => void;
  onRemove: () => void;
}) {
  return (
    <>
      <Button variant="text" size="compact" label="md" aria-label={`수정, ${title}`} onClick={onEdit}>
        수정
      </Button>
      <Button
        variant="dangerText"
        size="compact"
        label="md"
        aria-label={`삭제, ${title}`}
        onClick={onRemove}
      >
        삭제
      </Button>
    </>
  );
}

type RecordActionsProps = {
  record: VolunteerRecordView;
  onEdit: (record: VolunteerRecordView) => void;
  onRemove: (record: VolunteerRecordView) => void;
};

function RecordActions({ record, onEdit, onRemove }: RecordActionsProps) {
  return (
    <>
      {record.attachment_path ? <CertificateDownload record={record} /> : null}
      {isPending(record.status) ? (
        <PendingActions
          title={record.title}
          onEdit={() => onEdit(record)}
          onRemove={() => onRemove(record)}
        />
      ) : null}
    </>
  );
}

function CertificateDownload({ record }: { record: VolunteerRecordView }) {
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDownload() {
    setIsDownloading(true);
    setError(null);
    try {
      await downloadWithTicket(
        () => volunteerApi.issueRecordDownloadTicket(recordId(record)),
        `${record.title} 확인서`,
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "확인서를 내려받지 못했습니다.");
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <>
      {error ? (
        <span role="alert" className="font-body text-body-sm text-error">
          {error}
        </span>
      ) : null}
      <Button
        variant="text"
        size="compact"
        label="md"
        aria-label={`확인서 받기, ${record.title}`}
        disabled={isDownloading}
        onClick={() => void handleDownload()}
      >
        {isDownloading ? "받는 중..." : "확인서 받기"}
      </Button>
    </>
  );
}

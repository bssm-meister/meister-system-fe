"use client";

import { useCallback, useEffect, useState } from "react";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageMain, PageTitle } from "@/components/shell/page-layout";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { EmptyCard, ListCard } from "@/components/ui/list-card";
import { StatCard, StatTile, type Stat } from "@/components/ui/stat-card";
import { EmptyRow } from "@/components/ui/table-rows";
import { ApiError, downloadWithTicket, useAcademicYear, volunteerApi } from "@/lib/api";
import type {
  VolunteerCriteriaView,
  VolunteerPlanView,
  VolunteerRecordView,
  VolunteerStats,
} from "@/lib/api/endpoints/volunteer";
import { cn } from "@/lib/cn";
import { WaveProgress } from "./wave-progress";

const columns: Array<{ caption: string; className?: string }> = [
  { caption: "활동명" },
  { caption: "교내/교외", className: "whitespace-nowrap" },
  { caption: "기관", className: "whitespace-nowrap" },
  { caption: "활동일", className: "whitespace-nowrap" },
  { caption: "인정/신청 시간", className: "text-right whitespace-nowrap" },
  { caption: "등록 경로", className: "whitespace-nowrap" },
  { caption: "상태", className: "whitespace-nowrap" },
  { caption: "확인서", className: "text-right whitespace-nowrap" },
];

const SOURCE_LABELS: Record<string, { label: string; tone: BadgeTone }> = {
  STUDENT: { label: "학생 신청", tone: "primary" },
  TEACHER: { label: "교사 직접 부여", tone: "serenity" },
  EXCEL_1365: { label: "1365 일괄", tone: "neutral" },
  EXCEL_NEIS: { label: "NEIS 일괄", tone: "neutral" },
};

const STATUS_LABELS: Record<string, { label: string; tone: BadgeTone }> = {
  SUBMITTED: { label: "대기", tone: "warning" },
  PENDING: { label: "대기", tone: "warning" },
  APPROVED: { label: "승인", tone: "success" },
  REJECTED: { label: "반려", tone: "error" },
  CANCELLED: { label: "취소", tone: "neutral" },
};

function getRecordId(record: VolunteerRecordView): number {
  const raw = record as Record<string, unknown>;
  return Number(raw.volunteer_id ?? record.record_id ?? 0);
}

function getRecordHours(record: VolunteerRecordView): number {
  const raw = record as Record<string, unknown>;
  if (record.approved_hours !== null && record.approved_hours !== undefined) {
    return Number(record.approved_hours);
  }
  return Number(raw.applied_hours ?? record.requested_hours ?? 0);
}

function getPlanHours(plan: VolunteerPlanView): number {
  const raw = plan as Record<string, unknown>;
  return Number(raw.estimated_hours ?? plan.planned_hours ?? 0);
}

export function StudentVolunteerView() {
  const { year } = useAcademicYear();
  const { open } = useDialog();

  const [statsData, setStatsData] = useState<VolunteerStats | null>(null);
  const [records, setRecords] = useState<VolunteerRecordView[]>([]);
  const [plans, setPlans] = useState<VolunteerPlanView[]>([]);
  const [criteria, setCriteria] = useState<VolunteerCriteriaView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadKey((key) => key + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [statsRes, recordsRes, plansRes, criteriaRes] = await Promise.all([
          volunteerApi.myStats(),
          volunteerApi.listRecords({ year: year || undefined, page: 1, size: 100 }),
          volunteerApi.listPlans({ year: year || undefined, page: 1, size: 100 }),
          volunteerApi.getCriteria({ year: year || undefined }).catch(() => null),
        ]);
        if (cancelled) return;
        setStatsData(statsRes);
        setRecords(Array.isArray(recordsRes.data?.items) ? recordsRes.data.items : []);
        setPlans(Array.isArray(plansRes.data?.items) ? plansRes.data.items : []);
        setCriteria(criteriaRes);
        setError(null);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : "봉사시간 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [year, reloadKey]);

  const goalHours = statsData?.goal_hours ?? criteria?.graduation_goal_hours ?? 85;
  const cumulativeHours = statsData?.cumulative_hours ?? 0;
  const achievementPct = statsData?.achievement_percentage ?? 0;
  const pendingHours = records
    .filter((r) => r.status === "SUBMITTED" || r.status === "PENDING")
    .reduce((sum, r) => sum + getRecordHours(r), 0);
  const assistantHours = statsData?.semester_assistant_hours ?? 0;
  const assistantCap = criteria?.assistant_semester_cap_hours ?? 20;

  const stats: Stat[] = [
    {
      title: "인정 누적",
      icon: "volunteer_activism",
      iconClass: "bg-success-container text-success",
      value: `${cumulativeHours}h`,
    },
    {
      title: "승인 대기",
      icon: "schedule",
      iconClass: "bg-warning-container text-warning",
      value: `${pendingHours}h`,
    },
    {
      title: "목표 달성률",
      icon: "trending_up",
      iconClass: "bg-info-container text-info",
      value: `${Math.round(achievementPct)}%`,
    },
    {
      title: "이번 학기 도우미",
      icon: "workspace_premium",
      iconClass: "bg-primary-soft text-primary",
      value: String(assistantHours),
      unit: `/ ${assistantCap}h`,
    },
  ];

  async function handleDownload(recordId: number) {
    setError(null);
    setDownloadingId(recordId);
    try {
      await downloadWithTicket(
        () => volunteerApi.issueRecordDownloadTicket(recordId),
        `volunteer_${recordId}`,
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "확인서 다운로드에 실패했습니다.");
    } finally {
      setDownloadingId(null);
    }
  }

  function openApply(mode: "record" | "plan") {
    open("volunteer-apply", {
      data: {
        mode,
        onSaved: () => void load(),
      },
    });
  }

  return (
    <PageMain>
      <div className="flex flex-col gap-gutter-md lg:gap-gutter-sm">
        <Breadcrumb items={["학생", "봉사시간"]} />
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <PageTitle>봉사시간</PageTitle>
          <div className="max-lg:w-full max-lg:grid max-lg:grid-cols-2 lg:flex lg:items-center gap-gutter-sm shrink-0">
            <Button
              variant="secondary"
              size="compact"
              onClick={() => openApply("plan")}
              className="gap-gutter-xs max-lg:min-h-11 max-lg:px-gutter-sm max-lg:rounded-full max-lg:border-outline-variant max-lg:text-label-md"
            >
              <Icon name="edit_document" className="text-[18px] text-primary max-lg:hidden" />
              사전 계획서 신청<span className="max-lg:hidden">&nbsp;(비포털)</span>
            </Button>
            <Button
              onClick={() => openApply("record")}
              className="max-lg:order-first gap-gutter-xs max-lg:min-h-11 max-lg:px-gutter-md max-lg:rounded-full"
            >
              <Icon name="add" className="text-[18px]" />
              봉사활동 신청
            </Button>
          </div>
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
      <section
        aria-label="봉사시간 요약 지표"
        className="grid grid-cols-4 gap-gutter-md items-stretch max-lg:hidden"
      >
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </section>
      <Card aria-label="봉사시간 달성 진행률" className="gap-gutter-sm">
        <div className="flex items-center justify-between gap-gutter-sm lg:gap-gutter-md">
          <div className="flex flex-col lg:flex-row lg:items-center lg:gap-gutter-sm">
            <h2 className="font-title text-title-md lg:text-title-lg text-on-surface">
              인증 봉사시간 달성률
            </h2>
            <span className="font-body text-body-sm text-on-surface-variant">
              졸업 권장 기준 {goalHours}h
            </span>
          </div>
          <span className="font-headline text-headline-md lg:font-title lg:text-title-lg text-primary tabular-nums whitespace-nowrap shrink-0">
            {cumulativeHours} / {goalHours}h
          </span>
        </div>
        <WaveProgress
          value={Math.min(cumulativeHours, goalHours)}
          max={goalHours}
          label={`인증 봉사시간 ${cumulativeHours} / ${goalHours}시간`}
        />
        <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs lg:hidden">
          {stats.map(({ title, value, unit }) => (
            <StatTile
              key={title}
              label={title}
              value={unit ? `${value} ${unit}` : value}
              valueClass={title === "승인 대기" ? "text-warning" : undefined}
            />
          ))}
        </div>
      </Card>
      <section aria-label="내 봉사활동 이력" className="flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between gap-gutter-sm">
          <h2 className="font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface">
            내 봉사활동 이력
          </h2>
          <span className="font-label text-label-md text-on-surface-variant tabular-nums">
            {loading ? "불러오는 중..." : `총 ${records.length}건`}
          </span>
        </div>
        <div className="flex flex-col gap-gutter-sm lg:hidden">
          {loading ? (
            <EmptyCard>봉사활동 이력을 불러오는 중입니다...</EmptyCard>
          ) : records.length === 0 ? (
            <EmptyCard>등록된 봉사활동 이력이 없습니다.</EmptyCard>
          ) : (
            records.map((item) => {
              const id = getRecordId(item);
              const hours = getRecordHours(item);
              const sourceInfo = SOURCE_LABELS[String(item.source ?? "STUDENT")] ?? {
                label: "기타",
                tone: "neutral" as BadgeTone,
              };
              const statusInfo = STATUS_LABELS[item.status] ?? {
                label: item.status,
                tone: "neutral" as BadgeTone,
              };
              const place = item.location_type === "OUTSCHOOL" ? "교외" : "교내";
              return (
                <ListCard
                  key={id}
                  title={item.title}
                  caption={`${item.activity_date} · ${place} · ${hours}h · ${sourceInfo.label}`}
                  trailing={
                    <Badge tone={statusInfo.tone} size="sm">
                      {statusInfo.label}
                    </Badge>
                  }
                />
              );
            })
          )}
        </div>
        <div className="bg-surface-container-lowest rounded-lg overflow-hidden max-lg:hidden">
          <table className="w-full border-collapse text-left">
            <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
              <tr>
                {columns.map((item) => (
                  <th
                    key={item.caption}
                    scope="col"
                    className={cn(
                      "px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant",
                      item.className,
                    )}
                  >
                    {item.caption}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {loading ? (
                <EmptyRow colSpan={columns.length}>봉사활동 이력을 불러오는 중입니다...</EmptyRow>
              ) : records.length === 0 ? (
                <EmptyRow colSpan={columns.length}>등록된 봉사활동 이력이 없습니다.</EmptyRow>
              ) : (
                records.map((item) => {
                  const id = getRecordId(item);
                  const hours = getRecordHours(item);
                  const sourceInfo = SOURCE_LABELS[String(item.source ?? "STUDENT")] ?? {
                    label: "기타",
                    tone: "neutral" as BadgeTone,
                  };
                  const statusInfo = STATUS_LABELS[item.status] ?? {
                    label: item.status,
                    tone: "neutral" as BadgeTone,
                  };
                  const hasAttachment = Boolean(item.attachment_path);
                  return (
                    <tr
                      key={id}
                      className="hover:bg-surface-container-low/50 transition-colors duration-state-change"
                    >
                      <td className="px-gutter-md py-gutter-md font-title text-title-md text-on-surface">
                        <div>{item.title}</div>
                        {item.is_disciplinary ? (
                          <span className="font-label text-label-sm text-error">
                            징계(선도) 봉사 · 85h 제외
                          </span>
                        ) : null}
                      </td>
                      <td className="px-gutter-md py-gutter-md font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                        {item.location_type === "OUTSCHOOL" ? "교외" : "교내"}
                      </td>
                      <td className="px-gutter-md py-gutter-md font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                        {item.organization}
                      </td>
                      <td className="px-gutter-md py-gutter-md font-body text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap">
                        {item.activity_date}
                      </td>
                      <td className="px-gutter-md py-gutter-md font-title text-title-md text-on-surface text-right tabular-nums whitespace-nowrap">
                        {hours}h
                      </td>
                      <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                        <Badge tone={sourceInfo.tone}>{sourceInfo.label}</Badge>
                      </td>
                      <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                        <Badge tone={statusInfo.tone}>{statusInfo.label}</Badge>
                      </td>
                      <td className="px-gutter-md py-gutter-md text-right whitespace-nowrap font-body text-body-sm text-on-surface-variant">
                        {hasAttachment && id > 0 ? (
                          <button
                            type="button"
                            disabled={downloadingId === id}
                            onClick={() => void handleDownload(id)}
                            className="inline-flex items-center gap-gutter-xs font-label text-label-md text-primary hover:underline disabled:opacity-50"
                          >
                            <Icon name="description" className="text-[16px]" />
                            {downloadingId === id ? "받는 중..." : "확인서 받기"}
                          </button>
                        ) : (
                          "—"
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
      {plans.length > 0 ? (
        <section aria-label="사전 계획서 내역" className="flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface">
              사전 계획서 내역
            </h2>
            <span className="font-label text-label-md text-on-surface-variant tabular-nums">
              총 {plans.length}건
            </span>
          </div>
          <div className="flex flex-col gap-gutter-sm">
            {plans.map((plan) => {
              const statusInfo = STATUS_LABELS[plan.status] ?? {
                label: plan.status,
                tone: "neutral" as BadgeTone,
              };
              return (
                <ListCard
                  key={plan.plan_id}
                  title={plan.title}
                  caption={`${plan.start_date} ~ ${plan.end_date} · ${plan.organization} · 예정 ${getPlanHours(plan)}h`}
                  trailing={
                    <Badge tone={statusInfo.tone} size="sm">
                      {statusInfo.label}
                    </Badge>
                  }
                />
              );
            })}
          </div>
        </section>
      ) : null}
      <div
        role="note"
        className="rounded-lg bg-info-container/60 p-gutter-md flex items-center gap-gutter-sm max-lg:hidden"
      >
        <Icon name="info" className="text-[18px] text-info shrink-0" />
        <p className="font-body text-body-sm text-on-info-container">
          징계(선도) 봉사는 인증 봉사시간 85시간에 들어가지 않습니다.
        </p>
      </div>
    </PageMain>
  );
}

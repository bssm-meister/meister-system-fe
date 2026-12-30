"use client";

import { useState } from "react";
import { PageMain, PageTitle } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorNotice } from "@/components/ui/error-notice";
import { EmptyCard } from "@/components/ui/list-card";
import { EmptyRow } from "@/components/ui/table-rows";
import {
  ApiError,
  downloadWithTicket,
  fetchAllPages,
  useAcademicYear,
  useAuth,
  volunteerApi,
} from "@/lib/api";
import {
  goalForGrade,
  type VolunteerCriteriaView,
  type VolunteerRecordView,
  type VolunteerStats,
} from "@/lib/api/endpoints/volunteer";
import { formatHours, formatKstDate } from "@/lib/certification";
import { cn } from "@/lib/cn";
import { useDataChanged } from "@/lib/data-events";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";
import {
  recordHoursLabel,
  recordId,
  recordPlace,
  recordSource,
  volunteerStatus,
} from "./volunteer-activity";
import {
  VOLUNTEER_MAX_RECOGNIZED_HOURS,
  calculateVolunteerCertScore,
  simulateVolunteerScore,
} from "./volunteer-simulator";
import { WaveProgress } from "./wave-progress";

const columns: Array<{ caption: string; className?: string }> = [
  { caption: "활동", className: "w-full" },
  { caption: "장소·기관" },
  { caption: "활동일" },
  { caption: "시간", className: "text-right" },
  { caption: "상태" },
];

export function StudentVolunteerView() {
  const { user } = useAuth();
  const { year } = useAcademicYear();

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

  useDataChanged("volunteer", () => {
    stats.reload();
    criteria.reload();
    records.reload();
  });

  const gradeMaxHours =
    goalForGrade(criteria.data, user?.grade) ??
    (stats.data?.goal_hours && stats.data.goal_hours > 0 ? stats.data.goal_hours : undefined) ??
    VOLUNTEER_MAX_RECOGNIZED_HOURS;

  const items = records.data?.items ?? [];
  const emptyMessage = `${year}학년도에 연계·등록된 봉사활동 내역이 없습니다. 봉사활동은 1365 및 NEIS 연계로 자동 반영됩니다.`;

  return (
    <PageMain>
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <PageTitle>봉사시간</PageTitle>
        <Badge tone="info" className="shrink-0">
          1365 · NEIS 자동 연계
        </Badge>
      </div>

      <p className="font-body text-body-sm text-on-surface-variant text-pretty">
        봉사활동 실적은 1365 및 나이스(NEIS)에서 연계되어 반영되므로 별도로 신청하거나 증빙을
        제출하지 않아도 됩니다.
      </p>

      {stats.error ? <ErrorNotice onRetry={stats.reload}>{stats.error}</ErrorNotice> : null}
      {stats.data ? (
        <HoursSummary stats={stats.data} criteria={criteria.data} />
      ) : stats.isLoading ? (
        <EmptyCard>누적 봉사시간을 불러오는 중입니다...</EmptyCard>
      ) : null}

      {/* 지금 시간을 모르면 0시간으로 계산해 보이지 않고, 위의 오류에서 다시 불러오게 한다. */}
      {stats.data ? (
        <VolunteerSimulatorCard baseHours={stats.data.cumulative_hours} maxHours={gradeMaxHours} />
      ) : null}

      <section aria-labelledby="vol-records" className="flex flex-col gap-gutter-sm">
        <div className="flex flex-wrap items-baseline justify-between gap-x-gutter-md gap-y-gutter-xs">
          <h2
            id="vol-records"
            className="font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface"
          >
            {year}학년도 연계·등록 봉사활동
          </h2>
          {items.length > 0 ? (
            <span className="font-label text-label-md text-on-surface-variant tabular-nums">
              {records.data?.truncated ? `${items.length}건만 표시` : `${items.length}건`}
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
                    actions={
                      record.attachment_path ? <CertificateDownload record={record} /> : null
                    }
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
                      <span className="sr-only">첨부</span>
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
                              {record.attachment_path ? (
                                <CertificateDownload record={record} />
                              ) : null}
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
    </PageMain>
  );
}

function VolunteerSimulatorCard({
  baseHours,
  maxHours,
}: {
  baseHours: number;
  maxHours: number;
}) {
  const [additionalInput, setAdditionalInput] = useState("");
  const parsed = Number(additionalInput);
  const additionalHours =
    additionalInput.trim() === "" || !Number.isFinite(parsed) || parsed < 0 ? 0 : parsed;
  const sim = simulateVolunteerScore(baseHours, additionalHours, maxHours);

  return (
    <Card aria-labelledby="vol-sim-title" className="gap-gutter-md">
      <div className="flex flex-wrap items-start justify-between gap-gutter-sm">
        <div className="flex flex-col gap-gutter-xs">
          <h2 id="vol-sim-title" className="font-title text-title-md lg:text-title-lg text-on-surface">
            봉사시간 인증 점수 모의 계산기
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant text-pretty">
            지금 누적 봉사시간에 더할 시간만 넣으세요. 앞으로 할 시간이나, 나이스플러스(neisplus.kr)에는
            있지만 위 누적에 아직 없는 시간입니다.
          </p>
        </div>
        <Badge tone="neutral" className="shrink-0">
          시간당 0.3점 · 최대 {sim.recognized_hours_cap}시간({sim.max_cert_score}점)
        </Badge>
      </div>

      <div className="grid md:grid-cols-[minmax(0,220px)_1fr] gap-gutter-md items-start">
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="sim-additional-hours" className="font-label text-label-md text-on-surface">
            더할 봉사시간 (시간)
          </label>
          <input
            id="sim-additional-hours"
            type="number"
            inputMode="decimal"
            min={0}
            max={999.5}
            step="0.5"
            value={additionalInput}
            onChange={(event) => setAdditionalInput(event.target.value)}
            placeholder="예: 12"
            aria-describedby="sim-sum"
            className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          <span
            id="sim-sum"
            className="font-label text-label-md text-on-surface-variant tabular-nums"
          >
            누적 {formatHours(sim.current_hours)} + 입력 {formatHours(sim.additional_hours)} ={" "}
            {formatHours(sim.projected_hours)}
          </span>
          {sim.current_hours > 0 && sim.additional_hours >= sim.current_hours ? (
            <p
              role="status"
              className="font-body text-body-sm text-on-surface tabular-nums text-pretty"
            >
              나이스플러스에 나온 전체 시간을 넣었다면,{" "}
              {sim.additional_hours > sim.current_hours
                ? `이미 누적된 ${formatHours(sim.current_hours)}을 빼고 ${formatHours(sim.additional_hours - sim.current_hours)}만 넣으세요.`
                : "모두 누적에 들어 있어 더할 시간이 없습니다."}
            </p>
          ) : null}
        </div>

        <dl className="grid grid-cols-2 sm:grid-cols-3 gap-gutter-sm rounded-md bg-surface-container-low p-gutter-md tabular-nums">
          <div className="flex flex-col">
            <dt className="font-label text-label-sm text-on-surface-variant">현재 누적 시간</dt>
            <dd className="font-title text-title-md text-on-surface">
              {formatHours(sim.current_hours)}
            </dd>
          </div>
          <div className="flex flex-col">
            <dt className="font-label text-label-sm text-on-surface-variant">예상 누적 시간</dt>
            <dd className="font-title text-title-md text-on-surface">
              {formatHours(sim.projected_hours)}
            </dd>
          </div>
          <div className="flex flex-col">
            <dt className="font-label text-label-sm text-on-surface-variant">
              인증 인정 시간 (최대 {sim.recognized_hours_cap}h)
            </dt>
            <dd className="font-title text-title-md text-on-surface">
              {formatHours(sim.projected_recognized_hours)}
            </dd>
          </div>
          <div className="flex flex-col">
            <dt className="font-label text-label-sm text-on-surface-variant">현재 인증 점수</dt>
            <dd className="font-title text-title-md text-on-surface">
              {sim.current_score}점
            </dd>
          </div>
          <div className="flex flex-col">
            <dt className="font-label text-label-sm text-on-surface-variant">
              예상 인증 점수 (최대 {sim.max_cert_score}점)
            </dt>
            <dd className="font-title text-title-md text-primary">
              {sim.projected_score}점
            </dd>
          </div>
          <div className="flex flex-col">
            <dt className="font-label text-label-sm text-on-surface-variant">예상 점수 변화</dt>
            <dd className="font-title text-title-md text-primary">
              {sim.score_delta >= 0 ? `+${sim.score_delta}점` : `${sim.score_delta}점`}
            </dd>
          </div>
        </dl>
      </div>

      <p className="font-body text-body-sm text-on-surface-variant text-pretty">
        실제 저장·제출되지 않는 모의 계산 결과입니다.
      </p>
    </Card>
  );
}

/** 입학 후 인정받은 시간과 졸업/인증 기준. */
function HoursSummary({
  stats,
  criteria,
}: {
  stats: VolunteerStats;
  criteria: VolunteerCriteriaView | null;
}) {
  const { user } = useAuth();
  const hours = stats.cumulative_hours;
  const goal = stats.goal_hours || goalForGrade(criteria, user?.grade) || 0;
  const assistantCap = criteria?.assistant_semester_cap_hours;
  const maxRecognizedHours =
    goalForGrade(criteria, user?.grade) ?? (goal > 0 ? goal : VOLUNTEER_MAX_RECOGNIZED_HOURS);
  const maxCertScore = Math.round((maxRecognizedHours * 0.3 + Number.EPSILON) * 100) / 100;
  const certScore = calculateVolunteerCertScore(hours, maxRecognizedHours);
  const recognizedHours = Math.min(hours, maxRecognizedHours);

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
        인증제 봉사 점수 {certScore}점 / {maxCertScore}점 (인정{" "}
        {formatHours(recognizedHours)} / 최대 {formatHours(maxRecognizedHours)})
        {assistantCap ? ` · 교내 도우미 한 학기 ${formatHours(assistantCap)}까지 인정` : ""}
        {stats.disciplinary_hours > 0
          ? ` · 징계 봉사 ${formatHours(stats.disciplinary_hours)}은 누적 시간에 들어가지 않습니다.`
          : ""}
      </p>
    </Card>
  );
}

function RejectReason({ item }: { item: VolunteerRecordView }) {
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
        aria-label={`${record.title} 확인서 받기`}
        disabled={isDownloading}
        onClick={() => void handleDownload()}
      >
        {isDownloading ? "받는 중..." : "확인서 받기"}
      </Button>
    </>
  );
}

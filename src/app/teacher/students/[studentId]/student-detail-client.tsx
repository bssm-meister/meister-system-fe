"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  certStatusText,
  certStatusTone,
  formatHours,
  formatKstDate,
  formatScore,
  submissionStatusText,
  submissionStatusTone,
} from "@/lib/certification";
import { ErrorNotice } from "@/components/ui/error-notice";
import { useKeyedLoad, type KeyedLoad } from "@/lib/hooks/use-keyed-load";
import type { CertificateData } from "@/components/dialogs/certificate-print-dialog";
import { useDialog } from "@/components/dialogs/dialog-provider";
import type { PointsGrantData } from "@/components/dialogs/points-grant-dialog";
import type { RecordRegisterData } from "@/components/dialogs/record-register-dialog";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { StatCard, type Stat } from "@/components/ui/stat-card";
import {
  ApiError,
  fetchAllPages,
  type PagedItems,
  pointsApi,
  studentApi,
  submissionsApi,
  teacherApi,
  useAcademicYear,
  volunteerApi,
} from "@/lib/api";
import { goalForGrade } from "@/lib/api/endpoints/volunteer";
import type { SubmissionDetailView } from "@/lib/api/endpoints/submissions";
import { cn } from "@/lib/cn";
import { notifyDataChanged, useDataChanged } from "@/lib/data-events";
import { formatPoints, pointLabel, pointTextClass } from "@/lib/points";
import { DoneNotice } from "../../form-parts";
import { ScoreEditForm } from "../../evidence/score-edit-form";
import { resolveItemMeta, useMaxScores } from "../../evidence/scores";
import { formatStudentCode } from "../students";

export function StudentDetailClient({ studentId }: { studentId: number }) {
  if (!Number.isInteger(studentId) || studentId < 1) {
    return (
      <div role="alert" className="flex flex-col items-start gap-gutter-md">
        <p className="font-body text-body-md text-on-surface">
          주소가 잘못되어 학생을 찾을 수 없습니다.
        </p>
        <BackToRoster />
      </div>
    );
  }
  return <StudentDetail studentId={studentId} />;
}

function BackToRoster() {
  return (
    <Link href="/teacher/students" className={buttonClass({ variant: "secondary", size: "compact" })}>
      담당 학생 목록으로
    </Link>
  );
}

function StudentDetail({ studentId }: { studentId: number }) {
  const { year } = useAcademicYear();
  const { open } = useDialog();
  const key = `${studentId}:${year}`;
  const { data: detail, error, isLoading, reload } = useKeyedLoad(key, () =>
    teacherApi.studentDetail(studentId, { year }),
  );
  const submissions = useKeyedLoad(key, () =>
    fetchAllPages(
      async (page, size) =>
        (await studentApi.submissions(studentId, { year, page, size })).data,
      { key: (row) => row.submission_id },
    ),
  );
  const points = useKeyedLoad(key, () =>
    fetchAllPages(
      async (page, size) =>
        (await pointsApi.list({ year, student_id: studentId, page, size })).data,
      { key: (record) => record.point_id },
    ),
  );
  const criteria = useKeyedLoad(String(year), () => volunteerApi.getCriteria({ year }));
  /** 점수를 고치고 있는 증빙. 폼은 그 증빙 바로 아래에 연다. */
  const [editingDetail, setEditingDetail] = useState<SubmissionDetailView | null>(null);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  const [submissionActionBusy, setSubmissionActionBusy] = useState(false);
  const [submissionActionError, setSubmissionActionError] = useState<{
    submissionId: number;
    message: string;
  } | null>(null);
  const [submissionActionNotice, setSubmissionActionNotice] = useState<string | null>(null);

  useDataChanged("submissions", () => {
    reload();
    submissions.reload();
  });
  useDataChanged("points", () => {
    reload();
    points.reload();
  });
  useDataChanged("volunteer", reload);

  async function startEditSubmission(submissionId: number) {
    if (submissionActionBusy) return;
    setSubmissionActionBusy(true);
    setSubmissionActionError(null);
    setSubmissionActionNotice(null);
    try {
      const fresh = await submissionsApi.detail(submissionId);
      if (!isCorrectable(fresh)) {
        setEditingDetail(null);
        setSubmissionActionError({
          submissionId,
          message: "확인 평가 인정 상태의 실적만 점수를 정정할 수 있습니다.",
        });
        return;
      }
      setEditingDetail(fresh);
    } catch (err) {
      setSubmissionActionError({
        submissionId,
        message: err instanceof ApiError ? err.message : "실적 상세 정보를 불러오지 못했습니다.",
      });
    } finally {
      setSubmissionActionBusy(false);
    }
  }

  function closeEditSubmission() {
    const button = editButtonRef.current;
    setEditingDetail(null);
    setSubmissionActionError(null);
    // 폼이 열려 있는 동안 버튼을 누를 수 없게 두므로 화면이 바뀐 뒤에 초점을 돌려준다.
    requestAnimationFrame(() => button?.focus());
  }

  /** 적던 점수와 사유는 그대로 두고 증빙만 최신 내용으로 바꾼다. */
  async function refreshEditing(submissionId: number, message: string) {
    setSubmissionActionError({ submissionId, message });
    submissions.reload();
    const fresh = await submissionsApi.detail(submissionId).catch(() => null);
    setEditingDetail((prev) =>
      prev?.submission_id !== submissionId ? prev : fresh && isCorrectable(fresh) ? fresh : null,
    );
  }

  async function handleDeleteSubmission(submissionId: number, label: string) {
    if (submissionActionBusy) return;
    setSubmissionActionBusy(true);
    setSubmissionActionError(null);
    setSubmissionActionNotice(null);
    try {
      const fresh = await submissionsApi.detail(submissionId);
      if (!window.confirm(`‘${label}’ 실적을 삭제할까요? 삭제하면 집계 점수에서 제외됩니다.`)) {
        return;
      }
      await submissionsApi.remove(submissionId, fresh.version);
      if (editingDetail?.submission_id === submissionId) setEditingDetail(null);
      setSubmissionActionNotice(`‘${label}’ 실적을 삭제했습니다.`);
      notifyDataChanged("submissions");
    } catch (err) {
      setSubmissionActionError({
        submissionId,
        message: err instanceof ApiError ? err.message : "실적을 삭제하지 못했습니다.",
      });
    } finally {
      setSubmissionActionBusy(false);
    }
  }

  if (!detail) {
    return isLoading || !error ? (
      <p role="status" className="font-body text-body-md text-on-surface-variant">
        학생 정보를 불러오는 중...
      </p>
    ) : (
      <div className="flex flex-col items-start gap-gutter-md *:first:w-full">
        <ErrorNotice onRetry={reload}>{error}</ErrorNotice>
        <BackToRoster />
      </div>
    );
  }

  const code = formatStudentCode(detail.grade, detail.class_num, detail.number);
  const students = [{ student_id: detail.student_id, name: detail.name, code }];
  const hours = detail.volunteer_hours?.cumulative_hours;
  const goal = goalForGrade(criteria.data, detail.grade) ?? undefined;
  const demerit = detail.net_demerit_points;
  const areas = detail.area_scores ?? [];

  const stats: Stat[] = [
    {
      title: "총점",
      icon: "analytics",
      iconClass: "bg-primary-soft text-primary",
      value: formatScore(detail.total_score),
      unit: detail.target_score ? `/ ${formatScore(detail.target_score)}` : undefined,
    },
    {
      title: "달성률",
      icon: "workspace_premium",
      iconClass: "bg-success-container text-success",
      value:
        typeof detail.achievement_rate === "number"
          ? `${detail.achievement_rate.toFixed(1)}%`
          : "—",
    },
    {
      title: "봉사시간",
      icon: "volunteer_activism",
      iconClass: "bg-serenity-soft text-on-serenity-soft",
      value: formatHours(hours),
      unit: goal ? `/ ${goal}시간` : undefined,
    },
    {
      title: "순벌점",
      icon: "shield",
      iconClass: "bg-surface-container text-on-surface-variant",
      value: formatScore(demerit),
      valueClass: typeof demerit === "number" && demerit >= 10 ? "text-error" : undefined,
    },
  ];

  const certificate: CertificateData = { studentId: detail.student_id };
  const pointsGrant: PointsGrantData = { students };
  const recordRegister: RecordRegisterData = { students };

  return (
    <>
      {error ? <ErrorNotice onRetry={reload}>{error}</ErrorNotice> : null}
      {submissionActionNotice ? (
        <DoneNotice
          message={submissionActionNotice}
          onClose={() => setSubmissionActionNotice(null)}
        />
      ) : null}
      <div className="flex flex-col gap-gutter-sm">
        <Breadcrumb items={["담당 학생", detail.name]} />
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-display-md-mobile lg:text-headline-lg text-on-surface tabular-nums">
              {detail.name} {code}
            </h1>
            <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
              {year}학년도 {detail.grade}학년 {detail.class_num}반 {detail.number}번
            </p>
          </div>
          <div className="grid grid-cols-3 gap-gutter-sm max-lg:w-full max-lg:*:px-gutter-xs">
            <Button
              variant="secondary"
              size="compact"
              label="md"
              onClick={() => open("certificate-print", { data: certificate })}
            >
              인증서 인쇄
            </Button>
            <Button
              variant="secondary"
              size="compact"
              label="md"
              onClick={() => open("points-grant", { data: pointsGrant })}
            >
              상벌점 부여
            </Button>
            <Button
              size="compact"
              label="md"
              onClick={() => open("record-register", { data: recordRegister })}
            >
              실적 등록
            </Button>
          </div>
        </div>
      </div>

      <section
        aria-label="요약"
        className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm lg:gap-gutter-md items-stretch"
      >
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </section>

      <CumulativeCard studentId={studentId} goal={goal} />

      <Card aria-label="영역별 점수" className="gap-gutter-sm">
        <CardHeader title="영역별 점수" />
        {areas.length === 0 ? (
          <p className="font-body text-body-md text-on-surface-variant">
            이 학년도에 집계된 영역 점수가 없습니다.
          </p>
        ) : (
          <table className="w-full border-collapse text-left tabular-nums">
            <thead className="border-b border-outline-variant/40 font-label text-label-md text-on-surface-variant">
              <tr>
                <th scope="col" className="py-gutter-sm">
                  영역
                </th>
                <th scope="col" className="py-gutter-sm text-right whitespace-nowrap">
                  점수 / 만점
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {areas.map((area) => (
                <tr key={area.area_id}>
                  <td className="py-gutter-sm font-title text-title-md text-on-surface">
                    {area.area_name}
                  </td>
                  <td className="py-gutter-sm text-right whitespace-nowrap font-body text-body-md text-on-surface-variant">
                    <span className="font-title text-title-md text-on-surface">
                      {formatScore(area.score, "")}
                    </span>{" "}
                    / {formatScore(area.max_score)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <HistoryCard
        title="증빙"
        list={submissions}
        emptyText="이 학년도에 낸 증빙이 없습니다."
        keyOf={(row) => row.submission_id}
        render={(row) => {
          const title = row.detail || row.item_name || "제목 없는 증빙";
          const isEditing = editingDetail?.submission_id === row.submission_id;
          const subParts = [row.area_name];
          if (row.detail && row.item_name && row.detail !== row.item_name) {
            subParts.push(row.item_name);
          }
          if (row.achieved_value && row.achieved_value !== title) {
            subParts.push(row.achieved_value);
          }
          subParts.push(formatKstDate(row.activity_date ?? row.created_at));
          if (row.reviewer_name) {
            subParts.push(`승인자: ${row.reviewer_name}`);
          }
          return (
            <>
              <div className="min-w-0 flex flex-col">
                <span className="font-title text-title-md text-on-surface">
                  {title}
                  {row.score !== null ? ` (${formatScore(row.score)})` : ""}
                </span>
                <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                  {subParts.join(" · ")}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-gutter-xs shrink-0">
                {row.score !== null ? (
                  <span className="font-title text-title-md text-on-surface tabular-nums">
                    {formatScore(row.score)}
                  </span>
                ) : null}
                <Badge tone={submissionStatusTone(row.status_code, row.status)} size="sm">
                  {submissionStatusText(row.status_code, row.status)}
                </Badge>
                {row.status_code === 3 ? (
                  <>
                    <Button
                      ref={isEditing ? editButtonRef : undefined}
                      variant="secondary"
                      size="sm"
                      label="md"
                      aria-label={`${title} 점수 정정`}
                      disabled={submissionActionBusy || isEditing}
                      onClick={() => void startEditSubmission(row.submission_id)}
                    >
                      정정
                    </Button>
                    <Button
                      variant="dangerText"
                      size="sm"
                      label="md"
                      disabled={submissionActionBusy}
                      onClick={() => void handleDeleteSubmission(row.submission_id, title)}
                    >
                      삭제
                    </Button>
                  </>
                ) : null}
              </div>
            </>
          );
        }}
        renderBelow={(row) => {
          const id = row.submission_id;
          const message =
            submissionActionError?.submissionId === id ? submissionActionError.message : null;
          const detail = editingDetail?.submission_id === id ? editingDetail : null;
          if (!message && !detail) return null;
          return (
            <>
              {message ? <ErrorNotice>{message}</ErrorNotice> : null}
              {detail ? (
                <ScoreCorrection
                  detail={detail}
                  onBusyChange={setSubmissionActionBusy}
                  onCancel={closeEditSubmission}
                  onSaved={(score) => {
                    closeEditSubmission();
                    setSubmissionActionNotice(
                      `‘${row.detail || row.item_name || "증빙"}’ 인정 점수를 ${score}점으로 정정했습니다.`,
                    );
                  }}
                  onConflict={(text) => void refreshEditing(id, text)}
                />
              ) : null}
            </>
          );
        }}
      />

      <HistoryCard
        title="상벌점"
        list={points}
        emptyText="이 학년도에 받은 상벌점이 없습니다."
        keyOf={(record) => record.point_id}
        render={(record) => (
          <>
            <div className="min-w-0 flex flex-col">
              <span className="font-title text-title-md text-on-surface">
                {record.rule_name ?? record.reason}
              </span>
              {record.rule_name && record.reason ? (
                <span className="font-body text-body-md text-on-surface-variant">
                  {record.reason}
                </span>
              ) : null}
              <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                {formatKstDate(record.occurred_at)}
                {record.assigned_by_name ? ` · ${record.assigned_by_name}` : ""}
              </span>
            </div>
            <span
              className={cn(
                "font-title text-title-md tabular-nums whitespace-nowrap shrink-0",
                pointTextClass[record.type],
              )}
            >
              {pointLabel[record.type]} {formatPoints(record.type, record.points)}
            </span>
          </>
        )}
      />
    </>
  );
}

/** 서버는 교사가 확인해 인정한 실적만 점수를 고치게 한다. */
const isCorrectable = (detail: SubmissionDetailView) =>
  detail.status_code === 3 && detail.approval_stage === "TEACHER_CONFIRMED";

/** 항목의 만점을 확인한 뒤에 점수 정정 폼을 연다. */
function ScoreCorrection({
  detail,
  ...props
}: Omit<React.ComponentProps<typeof ScoreEditForm>, "maxScore" | "itemMeta">) {
  const maxScores = useMaxScores();
  if (maxScores.isLoading) {
    return (
      <p role="status" className="font-body text-body-sm text-on-surface-variant">
        항목 배점을 확인하는 중...
      </p>
    );
  }
  const itemMeta = resolveItemMeta(detail, maxScores);
  return (
    <div className="rounded-md bg-surface-container-low p-gutter-md">
      <ScoreEditForm
        detail={detail}
        itemMeta={itemMeta}
        maxScore={itemMeta?.maxScore ?? maxScores.ofItem(detail.item_id)}
        {...props}
      />
    </div>
  );
}

/** 학년도와 상관없이 입학 후 쌓인 값. 서버가 주지 않은 값을 당해 값으로 채우지 않는다. */
function CumulativeCard({ studentId, goal }: { studentId: number; goal?: number }) {
  const { data, error, isLoading, reload } = useKeyedLoad(`cumulative:${studentId}`, () =>
    studentApi.cumulativeCertification(studentId),
  );
  useDataChanged("submissions", reload);
  useDataChanged("points", reload);
  useDataChanged("volunteer", reload);

  const status = data?.cert_status ?? data?.status;
  const hours = data?.volunteer_requirement?.completed_hours;
  return (
    <Card aria-label="3년 누적" className="gap-gutter-sm">
      <CardHeader title="3년 누적">
        {status ? <Badge tone={certStatusTone(status)}>{certStatusText(status)}</Badge> : null}
      </CardHeader>
      {error ? <ErrorNotice onRetry={reload}>{error}</ErrorNotice> : null}
      {isLoading ? (
        <p role="status" className="font-body text-body-md text-on-surface-variant">
          불러오는 중...
        </p>
      ) : data ? (
        <dl className="grid grid-cols-2 gap-gutter-sm tabular-nums">
          <div>
            <dt className="font-label text-label-md text-on-surface-variant">누적 총점</dt>
            <dd className="font-title text-title-lg text-on-surface">
              {formatScore(data.cumulative_score ?? data.total_score)}
            </dd>
          </div>
          <div>
            <dt className="font-label text-label-md text-on-surface-variant">누적 봉사시간</dt>
            <dd className="font-title text-title-lg text-on-surface">
              {formatHours(hours)}
              {goal ? (
                <span className="font-body text-body-md text-on-surface-variant"> / {goal}시간</span>
              ) : null}
            </dd>
          </div>
        </dl>
      ) : null}
    </Card>
  );
}

type HistoryCardProps<T> = {
  title: string;
  list: KeyedLoad<PagedItems<T>>;
  emptyText: string;
  keyOf: (row: T) => number;
  render: (row: T) => React.ReactNode;
  /** 그 줄 아래에 이어서 보일 폼이나 오류 */
  renderBelow?: (row: T) => React.ReactNode;
};

function HistoryCard<T>({
  title,
  list,
  emptyText,
  keyOf,
  render,
  renderBelow,
}: HistoryCardProps<T>) {
  const { data, error, isLoading, reload } = list;
  return (
    <Card aria-label={title} className="gap-gutter-sm">
      <CardHeader title={title}>
        {data ? (
          <span className="font-label text-label-md text-on-surface-variant tabular-nums">
            {data.truncated ? `${data.total}건 중 ${data.items.length}건` : `${data.items.length}건`}
          </span>
        ) : null}
      </CardHeader>
      {error ? <ErrorNotice onRetry={reload}>{error}</ErrorNotice> : null}
      {isLoading ? (
        <p role="status" className="font-body text-body-md text-on-surface-variant">
          불러오는 중...
        </p>
      ) : data?.items.length === 0 ? (
        <p className="font-body text-body-md text-on-surface-variant">{emptyText}</p>
      ) : (
        <ul className="divide-y divide-outline-variant/30">
          {data?.items.map((row) => (
            <li key={keyOf(row)} className="py-gutter-sm flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-md">{render(row)}</div>
              {renderBelow?.(row)}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

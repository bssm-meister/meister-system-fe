"use client";

import { useId, useState } from "react";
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
  parseNormalizedNumber,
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
import { Field, fieldClass } from "../../form-parts";
import { SCORE_LIMIT } from "../../evidence/scores";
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
  const editFormId = useId();
  const [editingDetail, setEditingDetail] = useState<SubmissionDetailView | null>(null);
  const [editScore, setEditScore] = useState("");
  const [editReason, setEditReason] = useState("");
  const [submissionActionBusy, setSubmissionActionBusy] = useState(false);
  const [submissionActionError, setSubmissionActionError] = useState<string | null>(null);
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
      if (fresh.status_code !== 3 || fresh.approval_stage !== "TEACHER_CONFIRMED") {
        setSubmissionActionError("확인 평가 인정 상태의 실적만 점수를 정정할 수 있습니다.");
        return;
      }
      setEditingDetail(fresh);
      setEditScore(fresh.granted_score != null ? String(fresh.granted_score) : "");
      setEditReason("");
    } catch (err) {
      setSubmissionActionError(
        err instanceof ApiError ? err.message : "실적 상세 정보를 불러오지 못했습니다.",
      );
    } finally {
      setSubmissionActionBusy(false);
    }
  }

  async function handleSaveSubmissionScore(event: React.FormEvent) {
    event.preventDefault();
    if (!editingDetail || submissionActionBusy) return;
    const rawScore = editScore.trim();
    const numericScore = parseNormalizedNumber(rawScore);
    if (!rawScore || !Number.isFinite(numericScore) || numericScore < 0 || numericScore > SCORE_LIMIT) {
      setSubmissionActionError(`0 이상 ${SCORE_LIMIT} 이하의 점수를 입력해 주세요.`);
      return;
    }
    const trimmedReason = editReason.trim();
    if (!trimmedReason) {
      setSubmissionActionError("정정 사유를 입력해 주세요.");
      return;
    }
    setSubmissionActionBusy(true);
    setSubmissionActionError(null);
    try {
      await submissionsApi.updateScore(editingDetail.submission_id, {
        score: numericScore,
        reason: trimmedReason,
        version: editingDetail.version,
      });
      setEditingDetail(null);
      setEditScore("");
      setEditReason("");
      setSubmissionActionNotice(`인정 점수를 ${numericScore}점으로 정정했습니다.`);
      notifyDataChanged("submissions");
    } catch (err) {
      setSubmissionActionError(
        err instanceof ApiError ? err.message : "점수를 정정하지 못했습니다.",
      );
    } finally {
      setSubmissionActionBusy(false);
    }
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
      setSubmissionActionError(
        err instanceof ApiError ? err.message : "실적을 삭제하지 못했습니다.",
      );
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
        headerExtra={
          <>
            {submissionActionError ? (
              <ErrorNotice onRetry={() => setSubmissionActionError(null)}>
                {submissionActionError}
              </ErrorNotice>
            ) : null}
            {submissionActionNotice ? (
              <div
                role="status"
                className="rounded-md bg-primary-soft px-gutter-md py-gutter-xs font-body text-body-sm text-primary flex items-center justify-between gap-gutter-sm"
              >
                <span>{submissionActionNotice}</span>
                <button
                  type="button"
                  onClick={() => setSubmissionActionNotice(null)}
                  className="font-label text-label-md hover:underline shrink-0"
                >
                  닫기
                </button>
              </div>
            ) : null}
            {editingDetail ? (
              <form
                aria-busy={submissionActionBusy}
                onSubmit={(event) => void handleSaveSubmissionScore(event)}
                className="rounded-md border border-primary/30 bg-surface-container-low p-gutter-md flex flex-col gap-gutter-sm"
              >
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-title text-title-md text-on-surface">
                    인정 점수 정정 · {editingDetail.detail || editingDetail.item_name || "증빙"}
                  </span>
                </div>
                <fieldset disabled={submissionActionBusy} className="grid sm:grid-cols-2 gap-gutter-sm">
                  <Field label="새 인정 점수 (필수)" htmlFor={`${editFormId}-score`}>
                    <input
                      id={`${editFormId}-score`}
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={SCORE_LIMIT}
                      step="0.01"
                      required
                      value={editScore}
                      onChange={(event) => setEditScore(event.target.value)}
                      className={fieldClass}
                    />
                  </Field>
                  <Field label="정정 사유 (필수)" htmlFor={`${editFormId}-reason`}>
                    <input
                      id={`${editFormId}-reason`}
                      type="text"
                      required
                      maxLength={5000}
                      value={editReason}
                      onChange={(event) => setEditReason(event.target.value)}
                      placeholder="정정 사유를 입력해 주세요."
                      className={fieldClass}
                    />
                  </Field>
                </fieldset>
                <div className="flex items-center justify-end gap-gutter-xs">
                  <Button
                    variant="secondary"
                    size="compact"
                    disabled={submissionActionBusy}
                    onClick={() => {
                      setEditingDetail(null);
                      setSubmissionActionError(null);
                    }}
                  >
                    취소
                  </Button>
                  <Button type="submit" size="compact" disabled={submissionActionBusy}>
                    {submissionActionBusy ? "저장 중..." : "정정 저장"}
                  </Button>
                </div>
              </form>
            ) : null}
          </>
        }
        render={(row) => {
          const title = row.detail || row.item_name || "제목 없는 증빙";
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
                      variant="secondary"
                      size="sm"
                      label="md"
                      disabled={submissionActionBusy}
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
  headerExtra?: React.ReactNode;
  keyOf: (row: T) => number;
  render: (row: T) => React.ReactNode;
};

function HistoryCard<T>({ title, list, emptyText, headerExtra, keyOf, render }: HistoryCardProps<T>) {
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
      {headerExtra}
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
            <li
              key={keyOf(row)}
              className="py-gutter-sm flex items-center justify-between gap-gutter-md"
            >
              {render(row)}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

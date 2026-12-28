"use client";

import { useCallback, useEffect, useState } from "react";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { StatCard, type Stat } from "@/components/ui/stat-card";
import { pointsApi, studentApi, teacherApi, useAcademicYear } from "@/lib/api";
import type { PointView } from "@/lib/api/endpoints/points";
import type { StudentSubmissionRow } from "@/lib/api/endpoints/student";
import { formatKstDate } from "@/app/student/certification";
import { formatStudentCode } from "../students";
import { mapSubmissionActivities } from "./activities";

type TeacherStudentDetailResponse = {
  student_id: number;
  name: string;
  grade: number;
  class_num: number;
  number: number;
  total_score: number;
  target_score: number;
  achievement_rate: number;
  area_scores: Array<{
    area_id: number;
    area_name: string;
    score: number;
    max_score: number;
  }>;
  volunteer_hours: {
    cumulative_hours: number;
    is_85h_fulfilled: boolean;
  };
  net_demerit_points: number;
};

export function StudentDetailClient({ studentId }: { studentId: number }) {
  const { year } = useAcademicYear();
  const { open } = useDialog();
  const [detail, setDetail] = useState<TeacherStudentDetailResponse | null>(null);
  const [submissions, setSubmissions] = useState<StudentSubmissionRow[]>([]);
  const [points, setPoints] = useState<PointView[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!Number.isInteger(studentId) || studentId < 1) {
      setError("유효하지 않은 학생 ID입니다.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [detailRes, subRes, pointsRes] = await Promise.all([
        teacherApi.studentDetail(studentId) as unknown as Promise<TeacherStudentDetailResponse>,
        studentApi.submissions(studentId, { year, page: 1, size: 50 }).catch(() => ({
          data: { total: 0, items: [] as StudentSubmissionRow[] },
        })),
        pointsApi.list({ year, student_id: studentId, page: 1, size: 20 }).catch(() => ({
          data: { total: 0, items: [] as PointView[] },
        })),
      ]);
      setDetail(detailRes);
      setSubmissions(subRes.data?.items ?? []);
      setPoints(pointsRes.data?.items ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "학생 상세 정보를 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }, [studentId, year]);

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  if (loading && !detail) {
    return (
      <div role="status" className="p-gutter-lg text-on-surface-variant">
        학생 정보를 불러오는 중...
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div role="alert" className="rounded-md bg-error-container text-error p-gutter-md">
        {error ?? "학생 정보를 찾을 수 없습니다."}
      </div>
    );
  }

  const code = formatStudentCode(detail.grade, detail.class_num, detail.number);
  const activities = mapSubmissionActivities(submissions);

  const stats: Stat[] = [
    {
      title: "달성률",
      icon: "workspace_premium",
      iconClass: "bg-success-container text-success",
      value: `${detail.achievement_rate.toFixed(1)}%`,
    },
    {
      title: "총점 / 목표",
      icon: "analytics",
      iconClass: "bg-primary-soft text-primary",
      value: `${detail.total_score}`,
      unit: `/ ${detail.target_score}`,
    },
    {
      title: "누적 봉사",
      icon: "volunteer_activism",
      iconClass: "bg-serenity-soft text-on-serenity-soft",
      value: `${detail.volunteer_hours.cumulative_hours} / 85h`,
    },
    {
      title: "순수 벌점",
      icon: "shield",
      iconClass: detail.net_demerit_points >= 10 ? "bg-error-container text-error" : "bg-surface-container text-on-surface-variant",
      value: `${detail.net_demerit_points} 점`,
      valueClass: detail.net_demerit_points >= 10 ? "text-error" : undefined,
    },
  ];

  return (
    <>
      <div className="flex flex-col gap-gutter-sm">
        <Breadcrumb items={["교사", "담당 학생", detail.name]} />
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm lg:gap-gutter-md">
          <div className="flex items-center gap-gutter-sm lg:gap-gutter-md min-w-0">
            <div className="w-12 h-12 rounded-full bg-serenity/40 text-on-serenity-soft flex items-center justify-center font-headline text-headline-md shrink-0">
              {detail.name[0]}
            </div>
            <div className="flex items-center gap-gutter-sm min-w-0">
              <div>
                <h1 className="font-headline text-headline-lg text-on-surface tabular-nums">
                  {detail.name} {code}
                </h1>
                <p className="font-body text-body-sm text-on-surface-variant">
                  {detail.grade}학년 {detail.class_num}반 {detail.number}번
                </p>
              </div>
              <Badge tone={detail.volunteer_hours.is_85h_fulfilled ? "success" : "info"}>
                {detail.volunteer_hours.is_85h_fulfilled ? "봉사 충족" : "봉사 진행중"}
              </Badge>
            </div>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <Button
              variant="secondary"
              size="compact"
              onClick={() =>
                open("certificate-print", {
                  data: {
                    studentId: detail.student_id,
                    student: detail.name,
                    score: `${detail.total_score} / ${detail.target_score}`,
                    grade: `${detail.achievement_rate.toFixed(1)}%`,
                  },
                })
              }
              className="gap-gutter-xs"
            >
              <Icon name="print" className="text-[18px] text-primary" />
              인증서 인쇄
            </Button>
            <Button
              variant="secondary"
              size="compact"
              dialog="points-grant"
              className="gap-gutter-xs"
            >
              <Icon name="stars" className="text-[18px] text-primary" />
              상벌점 부여
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={() =>
                open("record-register", {
                  data: {
                    preselectedStudentId: detail.student_id,
                    preselectedStudentName: `${detail.name} ${code}`,
                    onSaved: load,
                  },
                })
              }
              className="gap-gutter-xs"
            >
              <Icon name="add" className="text-[18px]" />
              실적 직접 등록
            </Button>
          </div>
        </div>
      </div>

      <section
        aria-label="핵심 요약 지표"
        className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm lg:gap-gutter-md items-stretch"
      >
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </section>

      <Card aria-label="영역별 점수 현황" className="gap-gutter-sm">
        <CardHeader title="영역별 점수 현황">
          <span className="font-label text-label-md text-on-surface-variant tabular-nums">
            {detail.total_score} / {detail.target_score}점
          </span>
        </CardHeader>
        <table className="w-full border-collapse text-left">
          <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
            <tr>
              <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant">
                영역
              </th>
              <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant text-right">
                획득 점수
              </th>
              <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant text-right">
                영역 만점
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/30 tabular-nums">
            {detail.area_scores.map((area) => (
              <tr key={area.area_id}>
                <td className="px-gutter-md py-gutter-sm font-title text-title-md text-on-surface">
                  {area.area_name}
                </td>
                <td className="px-gutter-md py-gutter-sm text-right font-title text-title-md text-primary">
                  {area.score}
                </td>
                <td className="px-gutter-md py-gutter-sm text-right font-body text-body-md text-on-surface-variant">
                  {area.max_score}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card aria-label="증빙 제출 이력" className="gap-gutter-sm">
        <CardHeader title="증빙 제출 이력">
          <span className="font-label text-label-md text-on-surface-variant tabular-nums">
            {activities.length}건
          </span>
        </CardHeader>
        {activities.length > 0 ? (
          <ul className="divide-y divide-outline-variant/30">
            {activities.map((activity) => (
              <li
                key={activity.id}
                className="py-gutter-sm flex items-center justify-between gap-gutter-sm"
              >
                <div className="min-w-0 flex flex-col">
                  <div className="flex items-center gap-gutter-xs font-title text-title-md">
                    <span className="text-on-surface truncate">{activity.title}</span>
                    {activity.amount ? (
                      <span className="text-primary tabular-nums shrink-0">{activity.amount}</span>
                    ) : null}
                  </div>
                  <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                    {activity.caption}
                  </span>
                </div>
                <Badge tone={activity.tone} className="shrink-0">
                  {activity.status}
                </Badge>
              </li>
            ))}
          </ul>
        ) : (
          <p className="font-body text-body-md text-on-surface-variant">
            등록된 증빙 내역이 없습니다.
          </p>
        )}
      </Card>

      <Card aria-label="상벌점 내역" className="gap-gutter-sm overflow-x-auto">
        <CardHeader title="상벌점 내역">
          <span className="font-label text-label-md text-on-surface-variant tabular-nums">
            {points.length}건
          </span>
        </CardHeader>
        {points.length > 0 ? (
          <table className="w-full border-collapse text-left">
            <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
              <tr>
                <th
                  scope="col"
                  className="px-gutter-sm py-gutter-sm font-label text-label-md text-on-surface-variant whitespace-nowrap"
                >
                  발생일
                </th>
                <th
                  scope="col"
                  className="px-gutter-sm py-gutter-sm font-label text-label-md text-on-surface-variant whitespace-nowrap"
                >
                  구분
                </th>
                <th
                  scope="col"
                  className="px-gutter-sm py-gutter-sm font-label text-label-md text-on-surface-variant"
                >
                  항목 / 사유
                </th>
                <th
                  scope="col"
                  className="px-gutter-sm py-gutter-sm font-label text-label-md text-on-surface-variant text-right whitespace-nowrap"
                >
                  점수
                </th>
                <th
                  scope="col"
                  className="px-gutter-sm py-gutter-sm font-label text-label-md text-on-surface-variant whitespace-nowrap"
                >
                  부여 교사
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30 tabular-nums">
              {points.map((pt) => {
                const isMerit = pt.type === "MERIT";
                return (
                  <tr key={pt.point_id}>
                    <td className="px-gutter-sm py-gutter-sm font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                      {formatKstDate(pt.occurred_at)}
                    </td>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <Badge tone={isMerit ? "success" : "error"} size="sm">
                        {isMerit ? "상점" : "벌점"}
                      </Badge>
                    </td>
                    <td className="px-gutter-sm py-gutter-sm">
                      <div className="font-title text-label-lg text-on-surface">
                        {pt.rule_name ?? "상벌점"}
                      </div>
                      <div className="font-body text-body-sm text-on-surface-variant">
                        {pt.reason}
                      </div>
                    </td>
                    <td
                      className={`px-gutter-sm py-gutter-sm text-right font-title text-title-md whitespace-nowrap ${
                        isMerit ? "text-success" : "text-error"
                      }`}
                    >
                      {pt.points > 0 ? `+${pt.points}` : pt.points}점
                    </td>
                    <td className="px-gutter-sm py-gutter-sm font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                      {pt.assigned_by_name ?? "관리자"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <p className="font-body text-body-md text-on-surface-variant">
            등록된 상벌점 내역이 없습니다.
          </p>
        )}
      </Card>
    </>
  );
}

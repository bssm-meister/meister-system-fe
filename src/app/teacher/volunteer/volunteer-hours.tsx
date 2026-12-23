"use client";

import { useState } from "react";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageTitle } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { EmptyCard } from "@/components/ui/list-card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { EmptyRow } from "@/components/ui/table-rows";
import { cn } from "@/lib/cn";
import { teacherCaption } from "../class-info";

const GOAL_HOURS = 85;

type Volunteer = {
  id: string;
  name: string;
  /** 인정된 누적 시간 */
  approved: number;
  semester: number;
  /** 심사를 기다리는 시간 */
  waiting: number;
  /** 심사를 기다리는 활동 */
  activity?: string;
};

const initialVolunteers: Volunteer[] = [
  {
    id: "2114",
    name: "김서연",
    approved: 62,
    semester: 14,
    waiting: 6,
    activity: "지역아동센터 학습 멘토링",
  },
  { id: "2104", name: "정우진", approved: 48, semester: 8, waiting: 4, activity: "해변 환경 정화" },
  { id: "2107", name: "김민준", approved: 92, semester: 18, waiting: 0 },
  {
    id: "2112",
    name: "한소희",
    approved: 74,
    semester: 12,
    waiting: 3,
    activity: "공공도서관 서가 정리",
  },
  { id: "2119", name: "오태민", approved: 86, semester: 16, waiting: 0 },
  {
    id: "2108",
    name: "박서준",
    approved: 55,
    semester: 10,
    waiting: 2,
    activity: "복지관 급식 보조",
  },
  { id: "2115", name: "최유진", approved: 104, semester: 20, waiting: 0 },
  { id: "2102", name: "강민서", approved: 79, semester: 15, waiting: 0 },
];

const columns = ["학생", "누적 인정", "목표 대비", "이번 학기", "대기", "관리"];

const cellClass = "px-gutter-md py-gutter-sm whitespace-nowrap";

export function VolunteerHours() {
  const [waitingOnly, setWaitingOnly] = useState(false);
  const [underGoalOnly, setUnderGoalOnly] = useState(false);
  const [volunteers, setVolunteers] = useState(initialVolunteers);
  const { open } = useDialog();
  const visible = volunteers.filter(
    ({ approved, waiting }) =>
      (!underGoalOnly || approved < GOAL_HOURS) && (!waitingOnly || waiting > 0),
  );

  function update(id: string, change: (volunteer: Volunteer) => Volunteer) {
    setVolunteers((current) =>
      current.map((volunteer) => (volunteer.id === id ? change(volunteer) : volunteer)),
    );
  }

  function approve(volunteer: Volunteer, hours: number) {
    return {
      ...volunteer,
      approved: volunteer.approved + hours,
      semester: volunteer.semester + hours,
    };
  }

  /** 기다리는 신청이 있으면 심사하고, 없으면 바로 부여한다. */
  function manage({ id, name, approved, waiting, activity = "" }: Volunteer) {
    if (waiting === 0) {
      return open("volunteer-grant", {
        data: { students: [`${name} ${id}`] },
        onSubmit: (form) =>
          update(id, (volunteer) => approve(volunteer, Number(form.get("vol-hours")))),
      });
    }
    open("volunteer-review", {
      data: {
        student: `${name} ${id}`,
        activity,
        date: "2026.11.22",
        requested: waiting,
        accumulated: approved,
        hours: waiting,
        reason: "",
      },
      onSubmit: (form) =>
        update(id, (volunteer) => ({
          ...approve(volunteer, form.get("decision") === "approve" ? Number(form.get("hours")) : 0),
          waiting: 0,
        })),
    });
  }

  return (
    <>
      <div className="flex flex-col gap-gutter-sm">
        <Breadcrumb items={["교사", "봉사시간"]} />
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-md max-lg:w-full">
            <PageTitle mobileTitle="봉사시간 관리" mobileCaption={teacherCaption}>
              봉사시간
            </PageTitle>
            <SegmentedTabs
              label="봉사시간 관리 보기"
              size="lg"
              items={[
                { label: "학생별 누적" },
                {
                  label: "신청 심사",
                  count: String(volunteers.filter(({ waiting }) => waiting > 0).length),
                },
                { label: "직접 부여·징계 봉사", dialog: "volunteer-grant" },
              ]}
              onChange={(index) => setWaitingOnly(index === 1)}
            />
          </div>
          <Button
            variant="primary"
            size="md"
            dialog="volunteer-grant"
            className="gap-gutter-xs max-lg:hidden"
          >
            <Icon name="group_add" className="text-[18px]" />
            봉사시간 일괄 부여
          </Button>
        </div>
      </div>
      <div className="flex lg:flex-wrap items-center justify-between gap-gutter-sm">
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
          {GOAL_HOURS}시간 미달만
        </button>
        <div className="flex items-center gap-gutter-sm min-w-0">
          <span className="font-body text-body-sm lg:font-label lg:text-label-md text-on-surface-variant truncate">
            2학년 1반 · 졸업 권장 기준 {GOAL_HOURS}h
          </span>
          <span
            aria-live="polite"
            className="font-label text-label-md text-on-surface tabular-nums whitespace-nowrap max-lg:sr-only"
          >
            {visible.length}명 표시
          </span>
        </div>
      </div>
      <Button
        variant="primary"
        size="md"
        dialog="volunteer-grant"
        className="w-full gap-gutter-xs rounded-sm! lg:hidden"
      >
        <Icon name="group_add" className="text-[18px]" />
        봉사시간 일괄 부여
      </Button>
      <section aria-label="학생별 누적 봉사시간">
        <div className="flex flex-col gap-gutter-sm lg:hidden">
          {visible.map((volunteer) => (
            <VolunteerCard
              key={volunteer.id}
              volunteer={volunteer}
              onOpen={() => manage(volunteer)}
            />
          ))}
          {visible.length === 0 ? <EmptyCard>조건에 맞는 학생이 없습니다.</EmptyCard> : null}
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
              {visible.map((volunteer) => {
                const { id, name, approved, semester, waiting } = volunteer;
                return (
                  <tr
                    key={id}
                    className="hover:bg-surface-container-low/40 transition-colors duration-state-change"
                  >
                    <td className={cellClass}>
                      <div className="flex items-center gap-gutter-sm">
                        <span className="font-body text-body-md font-medium text-on-surface">
                          {name}
                        </span>
                        <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                          {id}
                        </span>
                      </div>
                    </td>
                    <td className={cellClass}>
                      <span className="font-body text-body-md font-medium text-on-surface tabular-nums">
                        {approved}h
                      </span>
                    </td>
                    <td className={cellClass}>
                      <div className="flex items-center gap-gutter-sm">
                        <WaveBar id={id} name={name} hours={approved} />
                        <span
                          className={cn(
                            "font-label text-label-md tabular-nums",
                            approved < GOAL_HOURS ? "text-on-surface-variant" : "text-primary",
                          )}
                        >
                          {approved} / {GOAL_HOURS}h
                        </span>
                      </div>
                    </td>
                    <td className={cellClass}>
                      <span className="font-body text-body-md text-on-surface-variant tabular-nums">
                        {semester}h
                      </span>
                    </td>
                    <td className={cellClass}>
                      {waiting > 0 ? (
                        <Badge tone="warning" className="tabular-nums">
                          {waiting}h
                        </Badge>
                      ) : (
                        <span className="font-body text-body-md text-on-surface-variant">—</span>
                      )}
                    </td>
                    <td className={cn(cellClass, "text-right")}>
                      {waiting > 0 ? (
                        <Button
                          variant="tonal"
                          size="sm"
                          label="md"
                          onClick={() => manage(volunteer)}
                        >
                          이 학생 신청 심사
                        </Button>
                      ) : (
                        <Button
                          variant="secondary"
                          size="sm"
                          label="md"
                          onClick={() => manage(volunteer)}
                        >
                          봉사시간 직접 부여
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {visible.length === 0 ? (
                <EmptyRow colSpan={columns.length}>조건에 맞는 학생이 없습니다.</EmptyRow>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

/** 누르면 대기 중인 신청 심사나 직접 부여로 이어지는 모바일 카드 */
function VolunteerCard({ volunteer, onOpen }: { volunteer: Volunteer; onOpen: () => void }) {
  const { id, name, approved, semester, waiting } = volunteer;
  const reached = approved >= GOAL_HOURS;

  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={onOpen}
      className="w-full text-left rounded-md bg-surface-container-lowest border border-outline-variant/60 p-gutter-md flex flex-col gap-gutter-sm focus-visible:outline-2 outline-primary"
    >
      <span className="w-full flex items-start justify-between gap-gutter-sm">
        <span className="flex flex-col min-w-0">
          <span className="font-label text-label-lg text-on-surface">
            {name} {id}
          </span>
          <span className="font-body text-body-sm text-on-surface-variant">
            {approved} / {GOAL_HOURS}h · 이번 학기 {semester}h
            {waiting > 0 ? ` · 대기 ${waiting}h` : null}
          </span>
        </span>
        <Badge tone={reached ? "success" : "warning"} size="sm">
          {reached ? "충족" : "미달"}
        </Badge>
      </span>
      <ProgressBar
        value={Math.min(approved, GOAL_HOURS)}
        max={GOAL_HOURS}
        size="md"
        barClassName={reached ? "bg-success" : "bg-warning"}
      />
    </button>
  );
}

const WAVE_WIDTH = 120;
const wavePath = `M0 7 Q 5 2, 10 7${Array.from({ length: 11 }, (_, index) => ` T ${(index + 2) * 10} 7`).join("")}`;

function WaveBar({ id, name, hours }: { id: string; name: string; hours: number }) {
  const filled = Math.min(hours, GOAL_HOURS);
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
      aria-valuemax={GOAL_HOURS}
      aria-label={`${name} 봉사시간 ${hours} / ${GOAL_HOURS}시간`}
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
            <rect x="0" y="0" width={Math.round((filled / GOAL_HOURS) * WAVE_WIDTH)} height="14" />
          </clipPath>
        </defs>
        <path {...line} className="text-surface-container-highest" />
        <path
          {...line}
          clipPath={`url(#${clipId})`}
          className={hours < GOAL_HOURS ? "text-warning" : "text-primary"}
        />
      </svg>
    </div>
  );
}

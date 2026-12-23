"use client";

import { useState } from "react";
import Link from "next/link";
import { usePanelScroll } from "@/components/shell/use-panel-scroll";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { EmptyCard, ListCard } from "@/components/ui/list-card";
import { SelectableRow, EmptyRow } from "@/components/ui/table-rows";
import { cn } from "@/lib/cn";

type Status = "인증 가능" | "검토중" | "보완 필요";

type Student = {
  no: string;
  id: string;
  name: string;
  total: number;
  threeYearTotal: string;
  volunteer: number;
  demerit: number;
  status: Status;
  areas: Array<{ name: string; score: number; grade: string }>;
};

const statusTone: Record<Status, BadgeTone> = {
  "인증 가능": "success",
  검토중: "info",
  "보완 필요": "warning",
};

const columns = [
  { caption: "번호" },
  { caption: "이름" },
  { caption: "당해 총점" },
  { caption: "3년 누적" },
  { caption: "미달 영역" },
  { caption: "봉사" },
  { caption: "벌점" },
  { caption: "인증 상태" },
];

const students: Student[] = [
  {
    no: "02",
    id: "2102",
    name: "강민서",
    total: 798,
    threeYearTotal: "1,612",
    volunteer: 79,
    demerit: 2,
    status: "검토중",
    areas: [
      { name: "직업기초능력", score: 84, grade: "A" },
      { name: "전문기술역량", score: 262, grade: "S" },
      { name: "인성/직업의식", score: 164, grade: "A" },
      { name: "인문학적 소양", score: 172, grade: "S" },
      { name: "외국어 능력", score: 116, grade: "B" },
    ],
  },
  {
    no: "04",
    id: "2104",
    name: "정우진",
    total: 642,
    threeYearTotal: "1,290",
    volunteer: 48,
    demerit: 21,
    status: "보완 필요",
    areas: [
      { name: "직업기초능력", score: 70, grade: "B" },
      { name: "전문기술역량", score: 218, grade: "A" },
      { name: "인성/직업의식", score: 138, grade: "B" },
      { name: "인문학적 소양", score: 152, grade: "A" },
      { name: "외국어 능력", score: 64, grade: "미달" },
    ],
  },
  {
    no: "07",
    id: "2107",
    name: "김민준",
    total: 714,
    threeYearTotal: "1,448",
    volunteer: 62,
    demerit: 8,
    status: "보완 필요",
    areas: [
      { name: "직업기초능력", score: 76, grade: "A" },
      { name: "전문기술역량", score: 248, grade: "S" },
      { name: "인성/직업의식", score: 150, grade: "A" },
      { name: "인문학적 소양", score: 168, grade: "S" },
      { name: "외국어 능력", score: 72, grade: "미달" },
    ],
  },
  {
    no: "08",
    id: "2108",
    name: "박서준",
    total: 756,
    threeYearTotal: "1,520",
    volunteer: 55,
    demerit: 3,
    status: "검토중",
    areas: [
      { name: "직업기초능력", score: 80, grade: "A" },
      { name: "전문기술역량", score: 250, grade: "S" },
      { name: "인성/직업의식", score: 158, grade: "A" },
      { name: "인문학적 소양", score: 160, grade: "A" },
      { name: "외국어 능력", score: 108, grade: "B" },
    ],
  },
  {
    no: "12",
    id: "2112",
    name: "한소희",
    total: 824,
    threeYearTotal: "1,690",
    volunteer: 90,
    demerit: 12,
    status: "인증 가능",
    areas: [
      { name: "직업기초능력", score: 88, grade: "S" },
      { name: "전문기술역량", score: 272, grade: "S" },
      { name: "인성/직업의식", score: 168, grade: "A" },
      { name: "인문학적 소양", score: 174, grade: "S" },
      { name: "외국어 능력", score: 122, grade: "A" },
    ],
  },
  {
    no: "14",
    id: "2114",
    name: "김서연",
    total: 842,
    threeYearTotal: "1,734",
    volunteer: 92,
    demerit: 0,
    status: "인증 가능",
    areas: [
      { name: "직업기초능력", score: 92, grade: "S" },
      { name: "전문기술역량", score: 280, grade: "S" },
      { name: "인성/직업의식", score: 170, grade: "A" },
      { name: "인문학적 소양", score: 176, grade: "S" },
      { name: "외국어 능력", score: 124, grade: "A" },
    ],
  },
  {
    no: "15",
    id: "2115",
    name: "최유진",
    total: 868,
    threeYearTotal: "1,786",
    volunteer: 104,
    demerit: 0,
    status: "인증 가능",
    areas: [
      { name: "직업기초능력", score: 94, grade: "S" },
      { name: "전문기술역량", score: 286, grade: "S" },
      { name: "인성/직업의식", score: 176, grade: "S" },
      { name: "인문학적 소양", score: 180, grade: "S" },
      { name: "외국어 능력", score: 132, grade: "A" },
    ],
  },
  {
    no: "19",
    id: "2119",
    name: "오태민",
    total: 690,
    threeYearTotal: "1,396",
    volunteer: 86,
    demerit: 6,
    status: "보완 필요",
    areas: [
      { name: "직업기초능력", score: 74, grade: "B" },
      { name: "전문기술역량", score: 236, grade: "A" },
      { name: "인성/직업의식", score: 144, grade: "B" },
      { name: "인문학적 소양", score: 148, grade: "A" },
      { name: "외국어 능력", score: 88, grade: "미달" },
    ],
  },
];

function shortArea(student: Student) {
  return student.areas.find((area) => area.grade === "미달")?.name;
}

/** 모바일 카드의 설명. 미달 영역이나 벌점이 있으면 그쪽을 먼저 보인다. */
function summary(student: Student) {
  const area = shortArea(student);
  return [
    `당해 ${student.total}`,
    area ? `미달 ${area}` : `누적 ${student.threeYearTotal}`,
    student.demerit >= 10 ? `벌점 ${student.demerit}` : `봉사 ${student.volunteer}h`,
  ].join(" · ");
}

function demeritClass(demerit: number, selected: boolean) {
  if (demerit >= 20) return "text-error";
  if (demerit >= 10) return "text-warning";
  return selected ? "text-on-surface" : "text-on-surface-variant";
}

function gradeClass(grade: string) {
  if (grade === "S") {
    return "bg-primary-soft text-primary max-lg:bg-success-container max-lg:text-on-success-container";
  }
  if (grade === "미달") return "bg-warning-container text-on-warning-container";
  return cn(
    "bg-surface-container text-on-surface",
    grade === "A" && "max-lg:bg-success-container max-lg:text-on-success-container",
  );
}

export function StudentRoster() {
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState("2107");
  const { panelRef, scrollToPanel } = usePanelScroll();

  const keyword = query.trim();
  const visibleStudents = students.filter(
    (student) =>
      (!status || student.status === status) &&
      (student.name.includes(keyword) || student.id.includes(keyword)),
  );
  const selected = students.find((student) => student.id === selectedId) ?? students[0];

  return (
    <div className="flex max-lg:flex-col lg:items-start gap-gutter-md">
      <div className="flex-1 min-w-0 flex flex-col gap-gutter-md lg:gap-gutter-sm">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm max-lg:w-full">
            <select
              aria-label="인증 상태 필터"
              className="shrink-0 min-h-10 pl-gutter-sm lg:pl-gutter-md pr-gutter-xl py-gutter-xs rounded-sm lg:rounded-md border border-outline-variant lg:border-outline-variant/50 bg-surface-container-lowest font-label text-label-md lg:text-label-lg text-on-surface focus:outline-hidden focus:ring-2 focus:ring-primary/40"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="">인증 상태 전체</option>
              <option value="인증 가능">인증 가능</option>
              <option value="검토중">검토중</option>
              <option value="보완 필요">보완 필요</option>
            </select>
            <div className="relative max-lg:flex-1 min-w-0 lg:w-56">
              <Icon
                name="search"
                className="text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
              />
              <input
                type="search"
                placeholder="학생 이름·번호 검색"
                aria-label="학생 이름·번호 검색"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="w-full min-h-10 pl-9 pr-gutter-sm py-gutter-xs rounded-sm lg:rounded-md border border-outline-variant lg:border-outline-variant/50 bg-surface-container-lowest font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:ring-2 focus:ring-primary/40"
              />
            </div>
          </div>
          <span
            aria-live="polite"
            className="font-label text-label-md text-on-surface-variant tabular-nums max-lg:sr-only"
          >
            {visibleStudents.length}명 표시
          </span>
        </div>
        <div className="flex flex-col gap-gutter-sm lg:hidden">
          {visibleStudents.map((student) => (
            <ListCard
              key={student.id}
              dense
              title={`${student.name} ${student.id}`}
              caption={summary(student)}
              trailing={
                <Badge tone={statusTone[student.status]} size="sm">
                  {student.status}
                </Badge>
              }
              selected={student === selected}
              onSelect={() => {
                setSelectedId(student.id);
                scrollToPanel();
              }}
            />
          ))}
          {visibleStudents.length === 0 ? (
            <EmptyCard>조건에 맞는 학생이 없습니다.</EmptyCard>
          ) : null}
        </div>
        <div className="bg-surface-container-lowest rounded-lg overflow-hidden max-lg:hidden">
          <table className="w-full border-collapse text-left">
            <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
              <tr>
                {columns.map((item) => (
                  <th
                    key={item.caption}
                    scope="col"
                    className="px-gutter-sm py-gutter-sm font-label text-label-md text-on-surface-variant whitespace-nowrap"
                  >
                    {item.caption}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {visibleStudents.map((item) => (
                <SelectableRow
                  key={item.id}
                  selected={item === selected}
                  selectedClassName="bg-primary-soft/60 hover:bg-primary-soft/80"
                  onSelect={() => setSelectedId(item.id)}
                >
                  <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                    <span
                      className={cn(
                        "font-body text-body-md tabular-nums",
                        item === selected ? "text-primary" : "text-on-surface-variant",
                      )}
                    >
                      {item.no}
                    </span>
                  </td>
                  <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                    <span className="font-title text-title-md text-on-surface">{item.name}</span>
                  </td>
                  <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                    <span className="font-body text-body-md text-on-surface tabular-nums">
                      {item.total}
                    </span>
                  </td>
                  <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                    <span className="font-body text-body-md text-on-surface-variant tabular-nums">
                      {item.threeYearTotal}
                    </span>
                  </td>
                  <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                    <span
                      className={cn(
                        "font-body text-body-md",
                        shortArea(item) ? "text-warning" : "text-on-surface-variant",
                      )}
                    >
                      {shortArea(item) ?? "—"}
                    </span>
                  </td>
                  <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                    <span className="font-body text-body-md text-on-surface tabular-nums">
                      {item.volunteer}h
                    </span>
                  </td>
                  <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                    <span
                      className={cn(
                        "font-body text-body-md tabular-nums",
                        demeritClass(item.demerit, item === selected),
                      )}
                    >
                      {item.demerit}
                    </span>
                  </td>
                  <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                    <Badge tone={statusTone[item.status]}>{item.status}</Badge>
                  </td>
                </SelectableRow>
              ))}
              {visibleStudents.length === 0 ? (
                <EmptyRow colSpan={8}>조건에 맞는 학생이 없습니다.</EmptyRow>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
      <aside
        ref={panelRef}
        aria-label="선택한 학생 상세"
        className="lg:w-[300px] xl:w-[340px] lg:shrink-0 bg-surface-container-lowest rounded-md lg:rounded-lg border border-outline-variant/60 lg:border-0 p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-sm lg:gap-gutter-md max-lg:scroll-mt-[72px]"
      >
        <div className="flex items-center lg:items-start justify-between gap-gutter-sm max-lg:pb-gutter-xs max-lg:border-b border-outline-variant/40">
          <div className="flex flex-col lg:gap-0.5 min-w-0">
            <span className="font-label text-label-md text-primary lg:hidden">학생 상세</span>
            <div className="flex items-baseline gap-gutter-xs font-title text-title-md text-on-surface">
              <h2 className="lg:font-headline lg:text-headline-md">{selected.name}</h2>
              <span className="lg:font-label lg:text-label-lg lg:text-on-surface-variant tabular-nums">
                {selected.id}
              </span>
              <span className="lg:hidden">· 2학년 1반</span>
            </div>
            <span className="font-label text-label-md text-on-surface-variant max-lg:hidden">
              2학년 1반
            </span>
          </div>
          <Badge tone={statusTone[selected.status]} className="whitespace-nowrap">
            {selected.status}
          </Badge>
        </div>
        <div className="bg-primary-soft lg:bg-surface-container-low rounded-sm lg:rounded-md p-gutter-sm lg:p-gutter-md flex items-baseline justify-between gap-gutter-sm max-lg:text-on-primary-soft">
          <span className="font-label lg:font-title text-label-lg lg:text-title-md lg:text-on-surface-variant">
            당해 총점
          </span>
          <div className="flex items-baseline gap-gutter-xs tabular-nums whitespace-nowrap">
            <span className="font-title lg:font-headline text-title-lg lg:text-headline-lg lg:text-on-surface">
              {selected.total}
            </span>
            <span className="font-title text-title-lg lg:text-title-md lg:text-on-surface-variant">
              / 900
            </span>
          </div>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <div className="font-label text-label-md text-on-surface-variant pb-1 max-lg:sr-only">
            영역별 현황
          </div>
          <div className="flex flex-col divide-y divide-outline-variant/30">
            {selected.areas.map((item) => (
              <div
                key={item.name}
                className="py-gutter-xs flex items-center justify-between gap-gutter-sm"
              >
                <span className="font-body text-body-md text-on-surface">{item.name}</span>
                <div className="flex items-center gap-gutter-sm tabular-nums">
                  <span
                    className={cn(
                      "font-label lg:font-title text-label-lg lg:text-title-md",
                      item.grade === "미달" ? "text-error lg:text-on-surface" : "text-on-surface",
                    )}
                  >
                    {item.score}
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center justify-center min-w-9 lg:min-w-8 px-1.5 py-0.5 rounded-sm font-label text-label-sm lg:text-label-md",
                      gradeClass(item.grade),
                    )}
                  >
                    {item.grade}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="pt-gutter-sm border-t border-outline-variant/40 flex items-center justify-between gap-gutter-sm">
          <span className="font-title text-title-md text-on-surface-variant">봉사</span>
          <span className="font-title text-title-md text-on-surface tabular-nums">
            {selected.volunteer} / 85h
          </span>
        </div>
        <Link
          href={`/teacher/students/${selected.id}`}
          className={buttonClass({
            variant: "neutral",
            size: "md",
            className: "w-full max-lg:rounded-sm",
          })}
        >
          상세 보기
        </Link>
      </aside>
    </div>
  );
}

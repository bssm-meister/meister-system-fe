import type { Metadata } from "next";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "담당 학생" };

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

const rows: Array<{
  no: string;
  noClass: string;
  name: string;
  total: string;
  threeYearTotal: string;
  area: string;
  areaClass: string;
  volunteer: string;
  demerit: string;
  demeritClass: string;
  status: string;
  statusTone: BadgeTone;
  className: string;
  ariaSelected?: boolean;
}> = [
  {
    no: "02",
    noClass: "text-on-surface-variant",
    name: "강민서",
    total: "798",
    threeYearTotal: "1,612",
    area: "—",
    areaClass: "text-on-surface-variant",
    volunteer: "79h",
    demerit: "2",
    demeritClass: "text-on-surface-variant",
    status: "검토중",
    statusTone: "info",
    className: "hover:bg-surface-container-low/50",
  },
  {
    no: "04",
    noClass: "text-on-surface-variant",
    name: "정우진",
    total: "642",
    threeYearTotal: "1,290",
    area: "외국어 능력",
    areaClass: "text-warning",
    volunteer: "48h",
    demerit: "21",
    demeritClass: "text-error",
    status: "보완 필요",
    statusTone: "warning",
    className: "hover:bg-surface-container-low/50",
  },
  {
    no: "07",
    noClass: "text-primary",
    name: "김민준",
    total: "714",
    threeYearTotal: "1,448",
    area: "외국어 능력",
    areaClass: "text-warning",
    volunteer: "62h",
    demerit: "8",
    demeritClass: "text-on-surface",
    status: "보완 필요",
    statusTone: "warning",
    className: "bg-primary-soft/60 hover:bg-primary-soft/80",
    ariaSelected: true,
  },
  {
    no: "08",
    noClass: "text-on-surface-variant",
    name: "박서준",
    total: "756",
    threeYearTotal: "1,520",
    area: "—",
    areaClass: "text-on-surface-variant",
    volunteer: "55h",
    demerit: "3",
    demeritClass: "text-on-surface-variant",
    status: "검토중",
    statusTone: "info",
    className: "hover:bg-surface-container-low/50",
  },
  {
    no: "12",
    noClass: "text-on-surface-variant",
    name: "한소희",
    total: "824",
    threeYearTotal: "1,690",
    area: "—",
    areaClass: "text-on-surface-variant",
    volunteer: "90h",
    demerit: "12",
    demeritClass: "text-warning",
    status: "인증 가능",
    statusTone: "success",
    className: "hover:bg-surface-container-low/50",
  },
  {
    no: "14",
    noClass: "text-on-surface-variant",
    name: "김서연",
    total: "842",
    threeYearTotal: "1,734",
    area: "—",
    areaClass: "text-on-surface-variant",
    volunteer: "92h",
    demerit: "0",
    demeritClass: "text-on-surface-variant",
    status: "인증 가능",
    statusTone: "success",
    className: "hover:bg-surface-container-low/50",
  },
  {
    no: "15",
    noClass: "text-on-surface-variant",
    name: "최유진",
    total: "868",
    threeYearTotal: "1,786",
    area: "—",
    areaClass: "text-on-surface-variant",
    volunteer: "104h",
    demerit: "0",
    demeritClass: "text-on-surface-variant",
    status: "인증 가능",
    statusTone: "success",
    className: "hover:bg-surface-container-low/50",
  },
  {
    no: "19",
    noClass: "text-on-surface-variant",
    name: "오태민",
    total: "690",
    threeYearTotal: "1,396",
    area: "외국어 능력",
    areaClass: "text-warning",
    volunteer: "86h",
    demerit: "6",
    demeritClass: "text-on-surface-variant",
    status: "보완 필요",
    statusTone: "warning",
    className: "hover:bg-surface-container-low/50",
  },
];

const areas = [
  {
    text: "직업기초능력",
    score: "76",
    grade: "A",
    className: "bg-surface-container text-on-surface",
  },
  { text: "전문기술역량", score: "248", grade: "S", className: "bg-primary-soft text-primary" },
  {
    text: "인성/직업의식",
    score: "150",
    grade: "A",
    className: "bg-surface-container text-on-surface",
  },
  { text: "인문학적 소양", score: "168", grade: "S", className: "bg-primary-soft text-primary" },
  {
    text: "외국어 능력",
    score: "72",
    grade: "미달",
    className: "bg-warning-container text-on-warning-container",
  },
];

export default function TeacherStudentsPage() {
  return (
    <main className="flex-1 min-w-0 p-gutter-lg flex flex-col gap-gutter-lg">
      <div className="flex flex-col gap-gutter-sm">
        <nav
          aria-label="경로"
          className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant"
        >
          <span>교사</span>
          <span aria-hidden="true">›</span>
          <span className="text-on-surface">담당 학생</span>
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-md">
            <h1 className="font-headline text-headline-lg text-on-surface">담당 학생</h1>
            <SegmentedTabs
              label="집계 기준"
              size="lg"
              items={[{ label: "당해 학년도" }, { label: "3년 누적" }]}
            />
          </div>
          <span className="font-label text-label-md text-on-surface-variant tabular-nums">
            2학년 1반 · 재학생 28명
          </span>
        </div>
      </div>
      <div className="flex items-start gap-gutter-md">
        <div className="flex-1 min-w-0 flex flex-col gap-gutter-sm">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <select
                id="status-filter"
                aria-label="인증 상태 필터"
                className="min-h-10 pl-gutter-md pr-gutter-xl py-gutter-xs rounded-md border border-outline-variant/50 bg-surface-container-lowest font-label text-label-lg text-on-surface focus:outline-hidden focus:ring-2 focus:ring-primary/40"
                defaultValue="all"
              >
                <option value="all">인증 상태 전체</option>
                <option value="인증 가능">인증 가능</option>
                <option value="검토중">검토중</option>
                <option value="보완 필요">보완 필요</option>
              </select>
              <div className="relative w-56">
                <Icon
                  name="search"
                  className="text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
                />
                <input
                  id="student-search"
                  type="search"
                  placeholder="학생 이름·번호 검색"
                  aria-label="학생 이름·번호 검색"
                  className="w-full min-h-10 pl-9 pr-gutter-sm py-gutter-xs rounded-md border border-outline-variant/50 bg-surface-container-lowest font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:ring-2 focus:ring-primary/40"
                />
              </div>
            </div>
            <span
              id="table-count"
              className="font-label text-label-md text-on-surface-variant tabular-nums"
            >
              8명 표시
            </span>
          </div>
          <div className="bg-surface-container-lowest rounded-lg overflow-hidden">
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
                {rows.map((item) => (
                  <tr
                    key={item.no}
                    className={cn(
                      "cursor-pointer transition-colors duration-state-change",
                      item.className,
                    )}
                    aria-selected={item.ariaSelected}
                  >
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <span className={cn("font-body text-body-md tabular-nums", item.noClass)}>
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
                      <span className={cn("font-body text-body-md", item.areaClass)}>
                        {item.area}
                      </span>
                    </td>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <span className="font-body text-body-md text-on-surface tabular-nums">
                        {item.volunteer}
                      </span>
                    </td>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <span
                        className={cn("font-body text-body-md tabular-nums", item.demeritClass)}
                      >
                        {item.demerit}
                      </span>
                    </td>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <Badge tone={item.statusTone}>{item.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <aside
          aria-label="선택한 학생 상세"
          className="w-[300px] xl:w-[340px] shrink-0 bg-surface-container-lowest rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="flex items-start justify-between gap-gutter-sm">
            <div className="flex flex-col gap-0.5">
              <div className="flex items-baseline gap-gutter-xs">
                <h2 id="detail-name" className="font-headline text-headline-md text-on-surface">
                  김민준
                </h2>
                <span
                  id="detail-id"
                  className="font-label text-label-lg text-on-surface-variant tabular-nums"
                >
                  2107
                </span>
              </div>
              <span className="font-label text-label-md text-on-surface-variant">2학년 1반</span>
            </div>
            <Badge tone="warning" id="detail-chip" className="whitespace-nowrap">
              보완 필요
            </Badge>
          </div>
          <div className="bg-surface-container-low rounded-md p-gutter-md flex items-baseline justify-between gap-gutter-sm">
            <span className="font-title text-title-md text-on-surface-variant">당해 총점</span>
            <div className="flex items-baseline gap-gutter-xs tabular-nums whitespace-nowrap">
              <span id="detail-score" className="font-headline text-headline-lg text-on-surface">
                714
              </span>
              <span className="font-title text-title-md text-on-surface-variant">/ 900</span>
            </div>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <div className="font-label text-label-md text-on-surface-variant pb-1">영역별 현황</div>
            <div id="detail-areas" className="flex flex-col divide-y divide-outline-variant/30">
              {areas.map((item) => (
                <div
                  key={item.text}
                  className="py-gutter-xs flex items-center justify-between gap-gutter-sm"
                >
                  <span className="font-body text-body-md text-on-surface">{item.text}</span>
                  <div className="flex items-center gap-gutter-sm tabular-nums">
                    <span className="font-title text-title-md text-on-surface">{item.score}</span>
                    <span
                      className={cn(
                        "inline-flex items-center justify-center min-w-8 px-1.5 py-0.5 rounded-sm font-label text-label-md",
                        item.className,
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
            <span id="detail-vol" className="font-title text-title-md text-on-surface tabular-nums">
              62 / 85h
            </span>
          </div>
          <Button variant="neutral" size="md" className="w-full">
            상세 보기
          </Button>
        </aside>
      </div>
    </main>
  );
}

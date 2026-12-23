import type { Metadata } from "next";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogButton } from "@/components/dialogs/dialog-button";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "상벌점 관리" };

const columns: Array<{ caption: string; className?: string }> = [
  { caption: "발생일" },
  { caption: "학생" },
  { caption: "구분" },
  { caption: "생활규정 항목" },
  { caption: "점수", className: "text-right" },
  { caption: "부여 교사" },
];

const rows: Array<{
  date: string;
  student: string;
  studentCaption: string;
  kind: string;
  kindTone: BadgeTone;
  item: string;
  score: string;
  scoreClass: string;
  grantedBy: string;
  grantedByClass: string;
  actions: React.ReactNode;
}> = [
  {
    date: "11.21",
    student: "정우진",
    studentCaption: "2104",
    kind: "벌점",
    kindTone: "error",
    item: "기숙사 무단 외출",
    score: "−5",
    scoreClass: "text-error",
    grantedBy: "박지훈·일반교사",
    grantedByClass: "text-on-surface-variant",
    actions: null,
  },
  {
    date: "11.19",
    student: "김민준",
    studentCaption: "2107",
    kind: "벌점",
    kindTone: "error",
    item: "기숙사 점호 불참",
    score: "−3",
    scoreClass: "text-error",
    grantedBy: "박지훈·일반교사",
    grantedByClass: "text-on-surface-variant",
    actions: null,
  },
  {
    date: "11.14",
    student: "오태민",
    studentCaption: "2119",
    kind: "벌점",
    kindTone: "error",
    item: "수업 중 휴대전화 사용",
    score: "−5",
    scoreClass: "text-error",
    grantedBy: "최유나·일반교사",
    grantedByClass: "text-on-surface-variant",
    actions: null,
  },
  {
    date: "10.30",
    student: "강민서",
    studentCaption: "2101",
    kind: "상점",
    kindTone: "primary",
    item: "학급 환경 정리 우수",
    score: "+3",
    scoreClass: "text-primary",
    grantedBy: "이서연·정담임",
    grantedByClass: "text-on-surface",
    actions: (
      <div className="inline-flex items-center gap-gutter-xs">
        <DialogButton
          dialog="points-edit"
          className="px-1.5 py-1 rounded-sm text-primary hover:bg-primary-soft font-label text-label-md transition-colors duration-state-change"
        >
          수정
        </DialogButton>
        <DialogButton
          dialog="delete-confirm"
          className="px-1.5 py-1 rounded-sm text-error hover:bg-error-container font-label text-label-md transition-colors duration-state-change"
        >
          삭제
        </DialogButton>
      </div>
    ),
  },
  {
    date: "10.22",
    student: "박서윤",
    studentCaption: "2109",
    kind: "상점",
    kindTone: "primary",
    item: "학급 환경 정리 우수",
    score: "+3",
    scoreClass: "text-primary",
    grantedBy: "이서연·정담임",
    grantedByClass: "text-on-surface",
    actions: (
      <div className="inline-flex items-center gap-gutter-xs">
        <DialogButton
          dialog="points-edit"
          className="px-1.5 py-1 rounded-sm text-primary hover:bg-primary-soft font-label text-label-md transition-colors duration-state-change"
        >
          수정
        </DialogButton>
        <DialogButton
          dialog="delete-confirm"
          className="px-1.5 py-1 rounded-sm text-error hover:bg-error-container font-label text-label-md transition-colors duration-state-change"
        >
          삭제
        </DialogButton>
      </div>
    ),
  },
  {
    date: "10.09",
    student: "윤지호",
    studentCaption: "2122",
    kind: "상점",
    kindTone: "primary",
    item: "교내 대회 운영 지원",
    score: "+6",
    scoreClass: "text-primary",
    grantedBy: "김도현·일반교사",
    grantedByClass: "text-on-surface-variant",
    actions: null,
  },
  {
    date: "10.02",
    student: "남궁현",
    studentCaption: "2110",
    kind: "벌점",
    kindTone: "error",
    item: "지각 3회 누적",
    score: "−2",
    scoreClass: "text-error",
    grantedBy: "이서연·정담임",
    grantedByClass: "text-on-surface",
    actions: (
      <div className="inline-flex items-center gap-gutter-xs">
        <DialogButton
          dialog="points-edit"
          className="px-1.5 py-1 rounded-sm text-primary hover:bg-primary-soft font-label text-label-md transition-colors duration-state-change"
        >
          수정
        </DialogButton>
        <DialogButton
          dialog="delete-confirm"
          className="px-1.5 py-1 rounded-sm text-error hover:bg-error-container font-label text-label-md transition-colors duration-state-change"
        >
          삭제
        </DialogButton>
      </div>
    ),
  },
];

export default function TeacherPointsPage() {
  return (
    <main className="flex-1 min-w-0 p-gutter-lg flex flex-col gap-gutter-lg">
      <div className="flex flex-col gap-gutter-sm">
        <nav
          aria-label="경로"
          className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant"
        >
          <span>교사</span>
          <span aria-hidden="true">›</span>
          <span className="text-on-surface">상벌점 관리</span>
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <h1 className="font-headline text-headline-lg text-on-surface">상벌점 관리</h1>
          <Button
            variant="secondary"
            size="compact"
            id="btn-my-only"
            aria-pressed={false}
            className="gap-gutter-xs"
          >
            <Icon name="person" className="text-[18px] text-primary" />
            내가 부여한 내역만
          </Button>
        </div>
      </div>
      <div className="flex items-start gap-gutter-md">
        <div className="flex-1 min-w-0 flex flex-col gap-gutter-sm">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <select
              aria-label="학급 필터"
              className="min-h-10 pl-gutter-md pr-gutter-xl py-gutter-xs rounded-md border border-outline-variant/50 bg-surface-container-lowest font-label text-label-lg text-on-surface focus:outline-hidden focus:ring-2 focus:ring-primary/40"
              defaultValue="2-1"
            >
              <option value="2-1">학급 2학년 1반</option>
              <option value="all">전체 학급</option>
            </select>
            <select
              id="type-filter"
              aria-label="구분 필터"
              className="min-h-10 pl-gutter-md pr-gutter-xl py-gutter-xs rounded-md border border-outline-variant/50 bg-surface-container-lowest font-label text-label-lg text-on-surface focus:outline-hidden focus:ring-2 focus:ring-primary/40"
              defaultValue="all"
            >
              <option value="all">구분 전체</option>
              <option value="상점">상점</option>
              <option value="벌점">벌점</option>
            </select>
            <select
              aria-label="기간 필터"
              className="min-h-10 pl-gutter-md pr-gutter-xl py-gutter-xs rounded-md border border-outline-variant/50 bg-surface-container-lowest font-label text-label-lg text-on-surface tabular-nums focus:outline-hidden focus:ring-2 focus:ring-primary/40"
              defaultValue="2026-09-11"
            >
              <option value="2026-09-11">기간 2026.09 – 2026.11</option>
              <option value="2026-all">2026학년도 전체</option>
            </select>
            <div className="relative flex-1 min-w-[160px]">
              <Icon
                name="search"
                className="text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
              />
              <input
                id="points-search"
                type="search"
                placeholder="학생·규정 항목"
                aria-label="학생·규정 항목"
                className="w-full min-h-10 pl-9 pr-gutter-sm py-gutter-xs rounded-md border border-outline-variant/50 bg-surface-container-lowest font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:ring-2 focus:ring-primary/40"
              />
            </div>
          </div>
          <div className="bg-surface-container-lowest rounded-lg overflow-hidden">
            <table className="w-full border-collapse text-left">
              <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                <tr>
                  {columns.map((item) => (
                    <th
                      key={item.caption}
                      scope="col"
                      className={cn(
                        "px-gutter-sm py-gutter-sm font-label text-label-md text-on-surface-variant whitespace-nowrap",
                        item.className,
                      )}
                    >
                      {item.caption}
                    </th>
                  ))}
                  <th
                    scope="col"
                    className="px-gutter-sm py-gutter-sm text-right font-label text-label-md text-on-surface-variant whitespace-nowrap"
                  >
                    <span className="sr-only">작업</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30">
                {rows.map((item) => (
                  <tr
                    key={item.date}
                    className="hover:bg-surface-container-low/40 transition-colors duration-state-change"
                  >
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <span className="font-body text-body-md text-on-surface-variant tabular-nums">
                        {item.date}
                      </span>
                    </td>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <div className="flex items-center gap-gutter-xs">
                        <span className="font-title text-title-md text-on-surface">
                          {item.student}
                        </span>
                        <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                          {item.studentCaption}
                        </span>
                      </div>
                    </td>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <Badge tone={item.kindTone}>{item.kind}</Badge>
                    </td>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <span className="font-body text-body-md text-on-surface">{item.item}</span>
                    </td>
                    <td className="px-gutter-sm py-gutter-sm text-right whitespace-nowrap">
                      <span
                        className={cn("font-title text-title-md tabular-nums", item.scoreClass)}
                      >
                        {item.score}
                      </span>
                    </td>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <span className={cn("font-body text-body-md", item.grantedByClass)}>
                        {item.grantedBy}
                      </span>
                    </td>
                    <td className="px-gutter-sm py-gutter-sm text-right whitespace-nowrap">
                      {item.actions}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="font-body text-body-sm text-on-surface-variant px-gutter-xs text-pretty">
            수정·삭제는 부여한 교사 본인만 할 수 있습니다. 부여 교사가 삭제된 내역은 관리자가
            처리합니다.
          </p>
        </div>
        <aside
          aria-label="생활규정 기반 상벌점 부여"
          className="w-[300px] xl:w-[340px] shrink-0 bg-surface-container-lowest rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
        >
          <h2 className="font-headline text-headline-md text-on-surface">생활규정 기반 상벌점</h2>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface-variant">대상 학생</span>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <Badge tone="serenity" className="gap-gutter-xs tabular-nums">
                <span>김민준 2107</span>
                <button
                  type="button"
                  aria-label="김민준 선택 해제"
                  className="inline-flex items-center justify-center text-on-serenity/80 hover:text-on-serenity"
                >
                  <Icon name="close" className="text-[14px]" />
                </button>
              </Badge>
              <button
                type="button"
                className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-md text-primary hover:bg-primary-soft font-label text-label-md transition-colors duration-state-change"
              >
                <Icon name="add" className="text-[16px]" />
                <span>학생 추가</span>
              </button>
            </div>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="rule-select"
              className="font-label text-label-md text-on-surface-variant"
            >
              생활규정 항목
            </label>
            <select
              id="rule-select"
              className="w-full min-h-10 pl-gutter-sm pr-gutter-xl py-gutter-xs rounded-md border border-outline-variant/50 bg-surface-container-low font-body text-body-md text-on-surface focus:outline-hidden focus:ring-2 focus:ring-primary/40"
              defaultValue="DM-04"
            >
              <option value="DM-04">기숙사 · 점호 불참 (DM-04)</option>
              <option value="DM-01">기숙사 · 무단 외출 (DM-01)</option>
              <option value="CL-02">학급 · 환경 정리 우수 (CL-02)</option>
              <option value="EV-01">교내 · 대회 운영 지원 (EV-01)</option>
            </select>
          </div>
          <div className="bg-surface-container-low rounded-md p-gutter-md flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <Badge tone="error" id="rule-kind-chip">
                벌점
              </Badge>
              <span
                id="rule-score"
                className="font-headline text-headline-lg text-error tabular-nums"
              >
                −3
              </span>
            </div>
            <span className="font-label text-label-md text-on-surface-variant">규정 고정 점수</span>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="occurred-date"
              className="font-label text-label-md text-on-surface-variant"
            >
              발생일 (필수)
            </label>
            <div className="relative">
              <input
                id="occurred-date"
                type="text"
                defaultValue="2026.11.25"
                className="w-full min-h-10 pl-gutter-sm pr-9 py-gutter-xs rounded-md border border-outline-variant/50 bg-surface-container-low font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:ring-2 focus:ring-primary/40"
              />
              <Icon
                name="calendar_today"
                className="text-[18px] text-on-surface-variant absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
            </div>
          </div>
          <Button variant="primary" size="md" className="w-full">
            상벌점 부여
          </Button>
        </aside>
      </div>
    </main>
  );
}

import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { DialogButton } from "@/components/dialogs/dialog-button";
import { Icon } from "@/components/ui/icon";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "인증 기준" };

const areas: Array<{
  text: string;
  className: string;
  caption: string;
  className2?: string;
  className3: string;
  current?: boolean;
}> = [
  {
    text: "직업기초능력",
    className: "font-body text-body-md",
    caption: "90",
    className2: "text-on-surface-variant",
    className3: "text-on-surface hover:bg-surface-container-low",
  },
  {
    text: "전문기술역량",
    className: "font-title text-title-md",
    caption: "270",
    className3: "bg-primary-soft/70 text-primary",
    current: true,
  },
  {
    text: "인성/직업의식",
    className: "font-body text-body-md",
    caption: "180",
    className2: "text-on-surface-variant",
    className3: "text-on-surface hover:bg-surface-container-low",
  },
  {
    text: "인문학적 소양",
    className: "font-body text-body-md",
    caption: "180",
    className2: "text-on-surface-variant",
    className3: "text-on-surface hover:bg-surface-container-low",
  },
  {
    text: "외국어 능력",
    className: "font-body text-body-md",
    caption: "180",
    className2: "text-on-surface-variant",
    className3: "text-on-surface hover:bg-surface-container-low",
  },
];

const columns: Array<{ caption: string; className?: string }> = [
  { caption: "항목" },
  { caption: "배점 유형" },
  { caption: "상한", className: "text-right" },
  { caption: "활성", className: "text-center" },
];

const rows = [
  {
    item: "국가기술자격",
    itemClass: "text-on-surface",
    points: "TIERED_DECAY",
    pointsClass: "text-on-surface",
    cap: "90",
    capClass: "text-on-surface",
    enabledEnabled: true,
    ariaLabel: "국가기술자격 활성",
    className: "bg-primary-soft/50",
  },
  {
    item: "교내·외 대회",
    itemClass: "text-on-surface",
    points: "LOOKUP_TABLE",
    pointsClass: "text-on-surface",
    cap: "60",
    capClass: "text-on-surface",
    enabledEnabled: true,
    ariaLabel: "교내·외 대회 활성",
    className: "hover:bg-surface-container-low/40",
  },
  {
    item: "프로젝트 산출물",
    itemClass: "text-on-surface",
    points: "MANUAL_RUBRIC",
    pointsClass: "text-on-surface",
    cap: "60",
    capClass: "text-on-surface",
    enabledEnabled: true,
    ariaLabel: "프로젝트 산출물 활성",
    className: "hover:bg-surface-container-low/40",
  },
  {
    item: "현장 실습·산학",
    itemClass: "text-on-surface",
    points: "FIXED",
    pointsClass: "text-on-surface",
    cap: "40",
    capClass: "text-on-surface",
    enabledEnabled: true,
    ariaLabel: "현장 실습·산학 활성",
    className: "hover:bg-surface-container-low/40",
  },
  {
    item: "특허·논문",
    itemClass: "text-on-surface-variant",
    points: "COUNT_BASED",
    pointsClass: "text-on-surface-variant",
    cap: "20",
    capClass: "text-on-surface-variant",
    enabledEnabled: false,
    ariaLabel: "특허·논문 활성",
    className: "hover:bg-surface-container-low/40",
  },
];

export default function AdminCriteriaPage() {
  return (
    <main className="flex-1 min-w-0 p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex flex-col gap-gutter-sm">
        <nav
          aria-label="경로"
          className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant"
        >
          <span>관리자</span>
          <span aria-hidden="true">›</span>
          <span className="text-on-surface">인증 기준</span>
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-md">
            <h1 className="font-headline text-headline-lg text-on-surface">인증 기준</h1>
            <SegmentedTabs
              label="인증 기준 분류"
              size="sm"
              items={[
                { label: "영역·세부 항목" },
                { label: "등급 급간", dialog: "grade-bands" },
                { label: "봉사시간 기준", dialog: "volunteer-criteria" },
                { label: "생활규정·벌점 알림", dialog: "rule-edit" },
              ]}
            />
          </div>
          <div className="flex items-center gap-gutter-sm">
            <Button variant="secondary" size="compact" dialog="year-create">
              이전 학년도 기준 복제
            </Button>
            <Button variant="secondary" size="compact" dialog="year-create">
              학년도 생성
            </Button>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-gutter-sm">
        <div className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-md bg-surface-container-lowest">
          <span className="font-title text-title-md text-on-surface tabular-nums">2026 학년도</span>
          <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-sm bg-success-container text-on-success-container font-label text-label-md">
            활성
          </span>
        </div>
        <button
          type="button"
          className="px-gutter-sm py-gutter-xs rounded-md text-on-surface-variant hover:bg-surface-container font-label text-label-md tabular-nums transition-colors duration-state-change"
        >
          2025학년도
        </button>
        <button
          type="button"
          className="px-gutter-sm py-gutter-xs rounded-md text-on-surface-variant hover:bg-surface-container font-label text-label-md tabular-nums transition-colors duration-state-change"
        >
          2024학년도
        </button>
      </div>
      <div className="flex items-start gap-gutter-md">
        <section
          aria-label="인증 영역 목록"
          className="w-[196px] xl:w-[220px] shrink-0 bg-surface-container-lowest rounded-lg p-gutter-md flex flex-col gap-gutter-sm"
        >
          <select
            aria-label="대상 학년 선택"
            className="w-full min-h-9 pl-gutter-sm pr-gutter-lg py-gutter-xs rounded-md border border-outline-variant/50 bg-surface-container-low font-label text-label-md text-on-surface focus:outline-hidden focus:ring-2 focus:ring-primary/40"
            defaultValue="2"
          >
            <option value="1">학년 1학년</option>
            <option value="2">학년 2학년</option>
            <option value="3">학년 3학년</option>
          </select>
          <ul className="flex flex-col gap-1">
            {areas.map((item) => (
              <li key={item.text}>
                <button
                  type="button"
                  className={cn(
                    "w-full flex items-center justify-between gap-gutter-xs px-gutter-sm py-gutter-sm rounded-md transition-colors duration-state-change",
                    item.className3,
                  )}
                  aria-current={item.current}
                >
                  <span className={item.className}>{item.text}</span>
                  <span className={cn("font-label text-label-md tabular-nums", item.className2)}>
                    {item.caption}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <DialogButton
            dialog="area-edit"
            className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-md text-primary hover:bg-primary-soft font-label text-label-md transition-colors duration-state-change"
          >
            <Icon name="add" className="text-[16px]" />
            <span>영역 추가</span>
          </DialogButton>
        </section>
        <section
          aria-label="세부 평가 항목"
          className="flex-1 min-w-0 bg-surface-container-lowest rounded-lg p-gutter-md flex flex-col gap-gutter-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-lg text-on-surface">
              전문기술역량·세부 평가 항목
            </h2>
            <Button
              variant="secondary"
              size="sm"
              label="md"
              dialog="item-edit"
              className="gap-gutter-xs"
            >
              <Icon name="add" className="text-[16px] text-primary" />
              항목 추가
            </Button>
          </div>
          <div className="overflow-x-auto">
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
                    className="px-gutter-sm py-gutter-sm font-label text-label-md text-on-surface-variant text-right whitespace-nowrap"
                  >
                    <span className="sr-only">편집</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30">
                {rows.map((item) => (
                  <tr key={item.item} className={item.className}>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <span className={cn("font-title text-title-md", item.itemClass)}>
                        {item.item}
                      </span>
                    </td>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <code
                        className={cn(
                          "inline-flex items-center px-1.5 py-0.5 rounded-sm bg-surface-container font-mono text-label-md",
                          item.pointsClass,
                        )}
                      >
                        {item.points}
                      </code>
                    </td>
                    <td className="px-gutter-sm py-gutter-sm text-right whitespace-nowrap">
                      <span className={cn("font-body text-body-md tabular-nums", item.capClass)}>
                        {item.cap}
                      </span>
                    </td>
                    <td className="px-gutter-sm py-gutter-sm text-center whitespace-nowrap">
                      <Switch aria-label={item.ariaLabel} defaultChecked={item.enabledEnabled} />
                    </td>
                    <td className="px-gutter-sm py-gutter-sm text-right whitespace-nowrap">
                      <DialogButton
                        dialog="item-edit"
                        className="px-1.5 py-1 rounded-sm text-primary hover:bg-primary-soft font-label text-label-md"
                      >
                        편집
                      </DialogButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pt-gutter-sm border-t border-outline-variant/40 flex flex-wrap items-center justify-between gap-gutter-sm">
            <p className="font-body text-body-sm text-on-surface-variant tabular-nums text-pretty">
              등급 급간 미리보기 — S 243점 이상 · A 216점 이상 · B 189점 이상 · 미달성 189점 미만
            </p>
            <DialogButton
              dialog="grade-bands"
              className="px-gutter-sm py-1 rounded-md text-primary hover:bg-primary-soft font-label text-label-md shrink-0 whitespace-nowrap transition-colors duration-state-change"
            >
              급간 설정
            </DialogButton>
          </div>
        </section>
        <aside
          aria-label="세부 평가 항목 설정"
          className="w-[264px] xl:w-[300px] shrink-0 bg-surface-container-lowest rounded-lg p-gutter-md flex flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-lg text-on-surface">국가기술자격</h2>
            <code className="px-1.5 py-0.5 rounded-sm bg-primary-soft text-primary font-mono text-label-md">
              편집중
            </code>
          </div>
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="scoring-type"
                className="font-label text-label-md text-on-surface-variant"
              >
                배점 유형
              </label>
              <select
                id="scoring-type"
                className="w-full min-h-9 pl-gutter-sm pr-gutter-lg py-gutter-xs rounded-md border border-outline-variant/50 bg-surface-container-low font-mono text-label-md text-on-surface focus:outline-hidden focus:ring-2 focus:ring-primary/40"
                defaultValue="TIERED_DECAY"
              >
                <option value="TIERED_DECAY">TIERED_DECAY</option>
                <option value="LOOKUP_TABLE">LOOKUP_TABLE</option>
                <option value="MANUAL_RUBRIC">MANUAL_RUBRIC</option>
                <option value="FIXED">FIXED</option>
                <option value="COUNT_BASED">COUNT_BASED</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label
                htmlFor="base-score"
                className="font-label text-label-md text-on-surface-variant"
              >
                1건 기준 점수
              </label>
              <input
                id="base-score"
                type="text"
                defaultValue="40"
                className="w-full min-h-9 px-gutter-sm py-gutter-xs rounded-md border border-outline-variant/50 bg-surface-container-low font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:ring-2 focus:ring-primary/40"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label
                htmlFor="decay-ratios"
                className="font-label text-label-md text-on-surface-variant"
              >
                회차별 반영 비율 (%)
              </label>
              <input
                id="decay-ratios"
                type="text"
                defaultValue="100 · 50 · 25"
                className="w-full min-h-9 px-gutter-sm py-gutter-xs rounded-md border border-outline-variant/50 bg-surface-container-low font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:ring-2 focus:ring-primary/40"
              />
            </div>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="item-cap"
                  className="font-label text-label-md text-on-surface-variant"
                >
                  항목 상한
                </label>
                <input
                  id="item-cap"
                  type="text"
                  defaultValue="90"
                  className="w-full min-h-9 px-gutter-sm py-gutter-xs rounded-md border border-outline-variant/50 bg-surface-container-low font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:ring-2 focus:ring-primary/40"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="max-count"
                  className="font-label text-label-md text-on-surface-variant"
                >
                  최대 인정 건수
                </label>
                <input
                  id="max-count"
                  type="text"
                  defaultValue="3"
                  className="w-full min-h-9 px-gutter-sm py-gutter-xs rounded-md border border-outline-variant/50 bg-surface-container-low font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:ring-2 focus:ring-primary/40"
                />
              </div>
            </div>
            <div className="pt-gutter-xs flex items-center justify-between">
              <span className="font-label text-label-lg text-on-surface">활성</span>
              <Switch aria-label="항목 활성 상태" defaultChecked />
            </div>
          </div>
          <div className="pt-gutter-sm border-t border-outline-variant/40 grid grid-cols-2 gap-gutter-sm">
            <button
              type="button"
              className="w-full inline-flex items-center justify-center px-gutter-sm py-gutter-xs min-h-10 rounded-md border border-outline-variant/50 bg-surface-container-lowest text-on-surface font-label hover:bg-surface-container transition-colors duration-state-change"
            >
              <span className="font-label text-label-lg">되돌리기</span>
            </button>
            <button
              type="button"
              className="w-full inline-flex items-center justify-center px-gutter-sm py-gutter-xs min-h-10 rounded-md bg-primary text-on-primary font-label hover:bg-primary/90 transition-colors duration-state-change"
            >
              <span className="font-label text-label-lg">저장</span>
            </button>
          </div>
        </aside>
      </div>
    </main>
  );
}

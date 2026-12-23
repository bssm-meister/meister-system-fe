import type { Metadata } from "next";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogButton } from "@/components/dialogs/dialog-button";
import { Icon } from "@/components/ui/icon";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "증빙 내역" };

const columns: Array<{ caption: string; className?: string }> = [
  { caption: "제출일", className: "whitespace-nowrap" },
  { caption: "영역 / 항목", className: "whitespace-nowrap" },
  { caption: "제목" },
  { caption: "점수", className: "text-right whitespace-nowrap" },
  { caption: "상태", className: "whitespace-nowrap" },
];

const rows: Array<{
  submittedAt: string;
  area: string;
  title: string;
  score: string;
  scoreClass: string;
  status: string;
  statusTone: BadgeTone;
  actions: React.ReactNode;
  className: string;
  ariaSelected?: boolean;
}> = [
  {
    submittedAt: "11.20",
    area: "외국어 능력 / 공인 어학",
    title: "TOEIC 성적표 (2회차)",
    score: "—",
    scoreClass: "text-on-surface-variant",
    status: "제출완료",
    statusTone: "pending",
    actions: (
      <DialogButton
        dialog="delete-confirm"
        className="font-label text-label-md text-error hover:underline"
      >
        삭제
      </DialogButton>
    ),
    className: "hover:bg-surface-container-low/50",
  },
  {
    submittedAt: "11.18",
    area: "전문기술역량 / 대회",
    title: "교내 해커톤 장려상",
    score: "—",
    scoreClass: "text-on-surface-variant",
    status: "검토중",
    statusTone: "info",
    actions: null,
    className: "hover:bg-surface-container-low/50",
  },
  {
    submittedAt: "11.02",
    area: "전문기술역량 / 자격증",
    title: "정보처리기능사 최종 합격",
    score: "40",
    scoreClass: "text-on-surface",
    status: "인정완료",
    statusTone: "success",
    actions: (
      <DialogButton
        dialog="appeal-create"
        className="font-label text-label-md text-primary hover:underline"
      >
        이의신청
      </DialogButton>
    ),
    className: "bg-primary-soft/50",
    ariaSelected: true,
  },
  {
    submittedAt: "10.27",
    area: "인문학적 소양 / 독서",
    title: "3분기 독서 기록",
    score: "—",
    scoreClass: "text-on-surface-variant",
    status: "재제출요청",
    statusTone: "warning",
    actions: (
      <DialogButton
        dialog="evidence-resubmit"
        className="font-label text-label-md text-primary hover:underline"
      >
        보완 재제출
      </DialogButton>
    ),
    className: "hover:bg-surface-container-low/50",
  },
  {
    submittedAt: "10.15",
    area: "인성/직업의식 / 교내 활동",
    title: "학생회 기획부 활동 보고",
    score: "0",
    scoreClass: "text-on-surface",
    status: "반려",
    statusTone: "error",
    actions: (
      <DialogButton
        dialog="evidence-resubmit"
        className="font-label text-label-md text-primary hover:underline"
      >
        보완 재제출
      </DialogButton>
    ),
    className: "hover:bg-surface-container-low/50",
  },
  {
    submittedAt: "09.30",
    area: "전문기술역량 / 프로젝트",
    title: "졸업 작품 중간 산출물",
    score: "30",
    scoreClass: "text-on-surface",
    status: "이의신청",
    statusTone: "appeal",
    actions: null,
    className: "hover:bg-surface-container-low/50",
  },
];

const progressSteps: Array<{ content: React.ReactNode; label: string; className: string }> = [
  {
    content: (
      <>
        <span className="w-6 h-6 rounded-full bg-success text-on-success inline-flex items-center justify-center shrink-0">
          <Icon name="check" className="text-[14px]" />
        </span>
        <span className="flex-1 h-0.5 bg-success" />
      </>
    ),
    label: "온라인 입력",
    className: "text-on-surface",
  },
  {
    content: (
      <>
        <span className="w-6 h-6 rounded-full bg-success text-on-success inline-flex items-center justify-center shrink-0">
          <Icon name="check" className="text-[14px]" />
        </span>
        <span className="flex-1 h-0.5 bg-outline-variant/40" />
      </>
    ),
    label: "확인 평가",
    className: "text-on-surface",
  },
  {
    content: (
      <>
        <span className="w-6 h-6 rounded-full bg-surface-container-high text-on-surface-variant inline-flex items-center justify-center font-label text-label-md tabular-nums shrink-0">
          3
        </span>
        <span className="flex-1 h-0.5 bg-outline-variant/40" />
      </>
    ),
    label: "인증위 심의",
    className: "text-on-surface-variant",
  },
  {
    content: (
      <span className="w-6 h-6 rounded-full bg-surface-container-high text-on-surface-variant inline-flex items-center justify-center font-label text-label-md tabular-nums shrink-0">
        4
      </span>
    ),
    label: "학교장 수여",
    className: "text-on-surface-variant",
  },
];

const evidenceMeta = [
  { caption: "영역/항목", title: "전문기술역량 / 자격증", className: "font-title text-title-md" },
  { caption: "제출일", title: "2026.11.02", className: "font-body text-body-md tabular-nums" },
  { caption: "인정 점수", title: "40", className: "font-title text-title-md tabular-nums" },
  { caption: "심사 교사", title: "이서연", className: "font-body text-body-md" },
];

export default function StudentEvidencePage() {
  return (
    <div className="flex-1 flex min-w-0">
      <main className="flex-1 min-w-0 p-gutter-lg flex flex-col gap-gutter-lg">
        <div className="flex flex-col gap-gutter-sm">
          <nav
            aria-label="경로"
            className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant"
          >
            <span>학생</span>
            <span aria-hidden="true">›</span>
            <span className="text-on-surface">증빙 내역</span>
          </nav>
          <div className="flex items-center justify-between gap-gutter-md">
            <h1 className="font-headline text-headline-lg text-on-surface">증빙 제출</h1>
            <Button
              variant="neutral"
              size="md"
              dialog="evidence-submit"
              className="gap-gutter-xs shrink-0"
            >
              <Icon name="add" className="text-[18px]" />
              신규 증빙 제출
            </Button>
          </div>
          <SegmentedTabs
            label="증빙 상태 필터"
            className="self-start"
            items={[
              { label: "전체" },
              { label: "제출완료·검토중" },
              { label: "인정완료" },
              { label: "반려·재제출요청" },
              { label: "이의신청" },
            ]}
          />
        </div>
        <section aria-label="증빙 목록 필터" className="flex flex-wrap items-center gap-gutter-sm">
          <select
            aria-label="학년도 필터"
            className="px-gutter-md py-gutter-sm rounded-md border-0 bg-surface-container-lowest font-body text-body-sm text-on-surface focus:ring-2 focus:ring-primary/40"
            defaultValue="학년도 2026"
          >
            <option>학년도 2026</option>
            <option>학년도 2025</option>
          </select>
          <select
            aria-label="인증 영역 필터"
            className="px-gutter-md py-gutter-sm rounded-md border-0 bg-surface-container-lowest font-body text-body-sm text-on-surface focus:ring-2 focus:ring-primary/40"
            defaultValue="인증 영역 전체 영역"
          >
            <option>인증 영역 전체 영역</option>
            <option>전문기술역량</option>
            <option>외국어 능력</option>
            <option>인문학적 소양</option>
            <option>인성/직업의식</option>
          </select>
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Icon
              name="search"
              className="text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
            />
            <input
              type="search"
              placeholder="제목 검색"
              aria-label="제목 검색"
              className="w-full pl-9 pr-gutter-md py-gutter-sm rounded-md border-0 bg-surface-container-lowest font-body text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:ring-2 focus:ring-primary/40"
            />
          </div>
        </section>
        <section aria-label="증빙 제출 목록" className="flex flex-col gap-gutter-sm">
          <div className="bg-surface-container-lowest rounded-lg overflow-hidden">
            <table className="w-full border-collapse text-left">
              <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                <tr>
                  {columns.map((item) => (
                    <th
                      key={item.caption}
                      scope="col"
                      className={cn(
                        "px-gutter-sm py-gutter-sm font-label text-label-md text-on-surface-variant",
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
                    <span className="sr-only">작업</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30">
                {rows.map((item) => (
                  <tr
                    key={item.submittedAt}
                    className={cn(
                      "cursor-pointer transition-colors duration-state-change",
                      item.className,
                    )}
                    aria-selected={item.ariaSelected}
                  >
                    <td className="px-gutter-sm py-gutter-md font-body text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap">
                      {item.submittedAt}
                    </td>
                    <td className="px-gutter-sm py-gutter-md font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                      {item.area}
                    </td>
                    <td className="px-gutter-sm py-gutter-md font-title text-title-md text-on-surface">
                      {item.title}
                    </td>
                    <td
                      className={cn(
                        "px-gutter-sm py-gutter-md font-title text-title-md text-right tabular-nums whitespace-nowrap",
                        item.scoreClass,
                      )}
                    >
                      {item.score}
                    </td>
                    <td className="px-gutter-sm py-gutter-md whitespace-nowrap">
                      <Badge tone={item.statusTone}>{item.status}</Badge>
                    </td>
                    <td className="px-gutter-sm py-gutter-md text-right whitespace-nowrap">
                      {item.actions}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
      <aside
        aria-label="선택된 증빙 상세 패널"
        className="w-[400px] shrink-0 bg-surface-container-lowest border-l border-outline-variant/40 p-gutter-lg flex flex-col justify-between gap-gutter-lg"
      >
        <div className="flex flex-col gap-gutter-lg">
          <div className="flex items-start justify-between gap-gutter-sm pb-gutter-md border-b border-outline-variant/40">
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <span className="font-label text-label-md text-on-surface-variant">
                증빙 상세 정보
              </span>
              <h2 className="font-headline text-headline-lg text-on-surface text-balance">
                정보처리기능사 최종 합격
              </h2>
            </div>
            <Badge tone="success" className="shrink-0 whitespace-nowrap mt-1">
              인정완료
            </Badge>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface-variant">인증 진행 단계</span>
            <ol aria-label="인증 진행 단계" className="grid grid-cols-4 gap-gutter-xs">
              {progressSteps.map((item) => (
                <li key={item.label} className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center gap-gutter-xs">{item.content}</div>
                  <span className={cn("font-label text-label-md leading-tight", item.className)}>
                    {item.label}
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <dl className="grid grid-cols-2 gap-gutter-md bg-surface-container-low rounded-lg p-gutter-md">
            {evidenceMeta.map((item) => (
              <div key={item.caption}>
                <dt className="font-label text-label-md text-on-surface-variant">{item.caption}</dt>
                <dd className={cn("text-on-surface mt-0.5", item.className)}>{item.title}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface-variant">첨부파일</span>
            <div className="flex items-center justify-between gap-gutter-sm p-gutter-md rounded-md bg-surface-container-low">
              <div className="flex items-center gap-gutter-sm min-w-0">
                <div className="w-8 h-8 rounded-sm bg-primary-soft text-primary flex items-center justify-center shrink-0">
                  <Icon name="description" className="text-[18px]" />
                </div>
                <div className="min-w-0">
                  <div className="font-body text-body-md text-on-surface">합격증명서.pdf</div>
                  <div className="font-label text-label-md text-on-surface-variant tabular-nums">
                    1.2 MB
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="font-label text-label-md text-primary hover:underline shrink-0 whitespace-nowrap"
              >
                첨부파일 열기
              </button>
            </div>
            <p className="font-body text-body-sm text-on-surface-variant">
              첨부파일은 60초 동안 유효한 일회용 링크로 열립니다.
            </p>
          </div>
          <div className="flex flex-col gap-gutter-sm">
            <span className="font-label text-label-md text-on-surface-variant">처리 이력</span>
            <ul className="divide-y divide-outline-variant/40">
              <li className="py-gutter-sm first:pt-0 flex items-start justify-between gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-body-sm text-on-surface">
                    확인 평가 완료 · 인정 점수 40점 부여
                  </span>
                  <span className="font-label text-label-md text-on-surface-variant">
                    심사 교사 이서연
                  </span>
                </div>
                <span className="font-label text-label-md text-on-surface-variant tabular-nums shrink-0">
                  11.04 14:20
                </span>
              </li>
              <li className="py-gutter-sm last:pb-0 flex items-start justify-between gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-body-sm text-on-surface">
                    증빙 자료 제출 완료
                  </span>
                  <span className="font-label text-label-md text-on-surface-variant">김서연</span>
                </div>
                <span className="font-label text-label-md text-on-surface-variant tabular-nums shrink-0">
                  11.02 16:05
                </span>
              </li>
            </ul>
          </div>
        </div>
        <div className="pt-gutter-md border-t border-outline-variant/40">
          <Button variant="secondary" size="compact" dialog="appeal-create" className="w-full">
            이의신청
          </Button>
        </div>
      </aside>
    </div>
  );
}

import Link from "next/link";
import type { Metadata } from "next";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { DialogButton } from "@/components/dialogs/dialog-button";
import { Icon } from "@/components/ui/icon";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { StaticForm } from "@/components/ui/static-form";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "내 현황" };

const summaryCards: Array<{
  icon: string;
  className: string;
  text: string;
  role?: string;
  badgeTone: BadgeTone;
  title: string;
  className2?: string;
  caption: string;
  content: React.ReactNode;
  caption2: string;
  className3: string;
  className4: string;
  content2: React.ReactNode;
  className5: string;
}> = [
  {
    icon: "workspace_premium",
    className: "bg-success-container text-success",
    text: "인증 가능",
    role: "status",
    badgeTone: "success",
    title: "총 인증 점수",
    caption: "기준 650점 이상",
    content: <span className="font-headline text-headline-lg text-on-surface">714</span>,
    caption2: "/ 900점",
    className3: "font-body text-body-md text-on-surface-variant",
    className4: "items-baseline gap-gutter-xs tabular-nums whitespace-nowrap min-w-0",
    content2: (
      <span className="font-label text-label-md text-success tabular-nums whitespace-nowrap">
        79.3% 달성
      </span>
    ),
    className5: "flex flex-wrap items-baseline justify-between gap-x-gutter-sm gap-y-gutter-xs",
  },
  {
    icon: "volunteer_activism",
    className: "bg-info-container text-info",
    text: "진행중",
    badgeTone: "info",
    title: "봉사시간",
    caption: "졸업 권장 85h",
    content: (
      <div className="flex items-baseline gap-gutter-xs whitespace-nowrap min-w-0">
        <span className="font-headline text-headline-lg text-on-surface">62</span>
        <span className="font-body text-body-md text-on-surface-variant">/ 85h</span>
      </div>
    ),
    caption2: "72.9%",
    className3: "font-label text-label-md text-primary tabular-nums whitespace-nowrap",
    className4:
      "flex-wrap items-baseline justify-between gap-x-gutter-sm gap-y-gutter-xs tabular-nums",
    content2: (
      <div
        className="w-full h-2 rounded-full bg-surface-container overflow-hidden"
        role="progressbar"
        aria-valuenow={62}
        aria-valuemin={0}
        aria-valuemax={85}
        aria-label="봉사시간 달성률"
      >
        <div className="h-full bg-primary rounded-full" style={{ width: "72.9%" }} />
      </div>
    ),
    className5: "flex flex-col gap-gutter-xs",
  },
  {
    icon: "stars",
    className: "bg-primary-soft text-primary",
    text: "양호",
    badgeTone: "success",
    title: "상벌점 현황",
    className2: "whitespace-nowrap",
    caption: "누계 · 순수 +6점",
    content: <span className="font-label text-label-md text-success">상점</span>,
    caption2: "+8",
    className3: "font-title text-title-lg text-success tabular-nums",
    className4:
      "bg-surface-container-low rounded-md px-gutter-sm py-gutter-xs items-center justify-between gap-gutter-xs whitespace-nowrap min-w-0",
    content2: (
      <div className="bg-surface-container-low rounded-md px-gutter-sm py-gutter-xs flex items-center justify-between gap-gutter-xs whitespace-nowrap min-w-0">
        <span className="font-label text-label-md text-error">벌점</span>
        <span className="font-title text-title-lg text-error tabular-nums">−2</span>
      </div>
    ),
    className5: "grid grid-cols-2 gap-gutter-xs",
  },
];

const areas: Array<{ caption: string; title: string; content: React.ReactNode; caption2: string }> =
  [
    {
      caption: "전공·직무",
      title: "195 / 250점",
      content: <div className="h-full bg-primary rounded-full" style={{ width: "78%" }} />,
      caption2: "자격증 2 · 해커톤 1",
    },
    {
      caption: "외국어",
      title: "130 / 150점",
      content: <div className="h-full bg-serenity rounded-full" style={{ width: "86.7%" }} />,
      caption2: "TOEIC 780점 달성",
    },
    {
      caption: "인성·봉사",
      title: "145 / 200점",
      content: <div className="h-full bg-primary rounded-full" style={{ width: "72.5%" }} />,
      caption2: "봉사 62h 반영",
    },
    {
      caption: "독서·인문",
      title: "124 / 150점",
      content: <div className="h-full bg-serenity rounded-full" style={{ width: "82.7%" }} />,
      caption2: "독서기록 8편 인정",
    },
    {
      caption: "기초학력",
      title: "120 / 150점",
      content: <div className="h-full bg-primary rounded-full" style={{ width: "80%" }} />,
      caption2: "교과 성취도 우수",
    },
  ];

const columns: Array<{
  caption: string;
  className?: string;
  ariaSort?: React.AriaAttributes["aria-sort"];
}> = [
  { caption: "영역" },
  { caption: "증빙 항목", ariaSort: "none" },
  { caption: "상태", ariaSort: "ascending" },
  { caption: "예상/인정 점수", className: "text-right" },
  { caption: "제출일", className: "text-right" },
  { caption: "상세", className: "text-right" },
];

const rows: Array<{
  area: string;
  item: string;
  status: string;
  statusTone: BadgeTone;
  score: string;
  submittedAt: string;
  ariaSelected?: boolean;
  className: string;
}> = [
  {
    area: "전공·직무",
    item: "정보처리기능사 자격증 사본",
    status: "재제출요청",
    statusTone: "warning",
    score: "40점",
    submittedAt: "2026.12.10",
    ariaSelected: true,
    className: "bg-primary-soft/50",
  },
  {
    area: "전공·직무",
    item: "2026 교내 SW 해커톤 우수상",
    status: "검토중",
    statusTone: "info",
    score: "35점",
    submittedAt: "2026.12.12",
    className: "hover:bg-surface-container-low/50",
  },
  {
    area: "외국어",
    item: "TOEIC 780점 성적표",
    status: "인정완료",
    statusTone: "success",
    score: "30점",
    submittedAt: "2026.12.04",
    className: "hover:bg-surface-container-low/50",
  },
  {
    area: "독서·인문",
    item: "독서감상문: 클린 아키텍처",
    status: "제출완료",
    statusTone: "pending",
    score: "15점",
    submittedAt: "2026.12.14",
    className: "hover:bg-surface-container-low/50",
  },
  {
    area: "전공·직무",
    item: "외부 오픈소스 컨트리뷰션",
    status: "이의신청",
    statusTone: "appeal",
    score: "25점",
    submittedAt: "2026.11.29",
    className: "hover:bg-surface-container-low/50",
  },
  {
    area: "기초학력",
    item: "교외 코딩 캠프 수료증",
    status: "반려",
    statusTone: "error",
    score: "0점",
    submittedAt: "2026.11.21",
    className: "hover:bg-surface-container-low/50",
  },
];

const evidenceMeta: Array<{
  caption: string;
  content: React.ReactNode;
  id?: string;
  className?: string;
}> = [
  {
    caption: "인증 영역",
    content: "전공·직무",
    id: "detail-area",
    className: "font-title text-title-md text-on-surface",
  },
  {
    caption: "배점 / 유형",
    content: (
      <>
        <span id="detail-score" className="font-title text-title-md text-on-surface tabular-nums">
          40점
        </span>
        <span className="font-mono text-mono-sm text-on-surface-variant bg-surface-container-lowest px-gutter-xs rounded-xs">
          FIXED
        </span>
      </>
    ),
    className: "flex items-center gap-gutter-xs",
  },
  {
    caption: "제출일",
    content: "2026.12.10",
    id: "detail-date",
    className: "font-body text-body-md text-on-surface tabular-nums",
  },
  {
    caption: "현재 상태",
    content: <Badge tone="warning">재제출요청</Badge>,
    id: "detail-status-wrap",
  },
];

const submitSteps: Array<{ content: React.ReactNode; label: string; className: string }> = [
  {
    content: (
      <>
        <span className="w-6 h-6 rounded-full bg-primary text-on-primary inline-flex items-center justify-center font-label text-label-md tabular-nums">
          1
        </span>
        <span className="flex-1 h-0.5 bg-primary" />
      </>
    ),
    label: "영역 선택",
    className: "text-on-surface",
  },
  {
    content: (
      <>
        <span className="w-6 h-6 rounded-full bg-surface-container-high text-on-surface-variant inline-flex items-center justify-center font-label text-label-md tabular-nums">
          2
        </span>
        <span className="flex-1 h-0.5 bg-outline-variant/50" />
      </>
    ),
    label: "실적·파일",
    className: "text-on-surface-variant",
  },
  {
    content: (
      <span className="w-6 h-6 rounded-full bg-surface-container-high text-on-surface-variant inline-flex items-center justify-center font-label text-label-md tabular-nums">
        3
      </span>
    ),
    label: "최종 확인",
    className: "text-on-surface-variant",
  },
];

export default function StudentDashboardPage() {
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
            <span className="text-on-surface">내 현황</span>
          </nav>
          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex flex-wrap items-center gap-gutter-md">
              <h1 className="font-headline text-headline-lg text-on-surface">
                2026 마이스터 역량인증 현황
              </h1>
              <SegmentedTabs
                label="현황 보기 전환"
                items={[
                  { label: "전체 요약" },
                  { label: "증빙 제출 현황" },
                  { label: "봉사·상벌점" },
                ]}
              />
            </div>
            <Link
              href="#certification-areas"
              className={buttonClass({
                variant: "secondary",
                size: "compact",
                className: "gap-gutter-xs",
              })}
            >
              <Icon name="menu_book" className="text-[18px] text-primary" />
              인증 기준표
            </Link>
          </div>
        </div>
        <section
          aria-label="핵심 인증 지표"
          className="grid grid-cols-3 gap-gutter-md items-stretch"
        >
          {summaryCards.map((item) => (
            <article
              key={item.icon}
              className="h-full bg-surface-container-lowest rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-sm"
            >
              <div className="flex flex-col gap-gutter-sm">
                <header className="flex items-center justify-between gap-gutter-xs">
                  <div
                    className={cn(
                      "w-8 h-8 rounded-md flex items-center justify-center shrink-0",
                      item.className,
                    )}
                  >
                    <Icon name={item.icon} className="text-[18px]" />
                  </div>
                  <Badge
                    tone={item.badgeTone}
                    role={item.role}
                    className="shrink-0 whitespace-nowrap"
                  >
                    {item.text}
                  </Badge>
                </header>
                <div>
                  <h2 className={cn("font-title text-title-md text-on-surface", item.className2)}>
                    {item.title}
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant">{item.caption}</p>
                </div>
              </div>
              <div className={cn("pt-gutter-xs", item.className5)}>
                <div className={cn("flex", item.className4)}>
                  {item.content}
                  <span className={item.className3}>{item.caption2}</span>
                </div>
                {item.content2}
              </div>
            </article>
          ))}
        </section>
        <section
          id="certification-areas"
          aria-label="5개 공식 인증 영역"
          className="scroll-mt-gutter-lg flex flex-col gap-gutter-sm"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-md text-on-surface">5개 영역별 인증 점수</h2>
            <span className="font-body text-body-md text-on-surface-variant tabular-nums">
              합계 714 / 900점
            </span>
          </div>
          <div className="grid grid-cols-5 gap-gutter-sm items-stretch">
            {areas.map((item) => (
              <article
                key={item.caption}
                className="h-full bg-surface-container-lowest rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-sm"
              >
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface-variant">
                    {item.caption}
                  </span>
                  <span className="font-title text-title-lg text-on-surface tabular-nums">
                    {item.title}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-surface-container overflow-hidden">
                  {item.content}
                </div>
                <p className="font-body text-body-sm text-on-surface-variant">{item.caption2}</p>
              </article>
            ))}
          </div>
        </section>
        <section aria-label="증빙 제출 내역" className="flex flex-col gap-gutter-sm">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-on-surface">내 증빙 제출 내역</h2>
              <span className="font-label text-label-lg text-primary tabular-nums">6건</span>
            </div>
            <div className="flex items-center gap-gutter-sm">
              <select
                aria-label="영역 필터"
                className="px-gutter-md py-gutter-xs rounded-md border-0 bg-surface-container-lowest font-body text-body-sm text-on-surface focus:ring-2 focus:ring-primary/40"
              >
                <option>전체 영역</option>
                <option>전공·직무</option>
                <option>외국어</option>
                <option>인성·봉사</option>
                <option>독서·인문</option>
                <option>기초학력</option>
              </select>
              <select
                aria-label="상태 필터"
                className="px-gutter-md py-gutter-xs rounded-md border-0 bg-surface-container-lowest font-body text-body-sm text-on-surface focus:ring-2 focus:ring-primary/40"
              >
                <option>전체 상태</option>
                <option>재제출요청</option>
                <option>검토중</option>
                <option>제출완료</option>
                <option>인정완료</option>
                <option>이의신청</option>
                <option>반려</option>
              </select>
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
                        "px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant",
                        item.className,
                      )}
                      aria-sort={item.ariaSort}
                    >
                      {item.caption}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30">
                {rows.map((item) => (
                  <tr
                    key={item.item}
                    aria-selected={item.ariaSelected}
                    className={cn(
                      "cursor-pointer transition-colors duration-state-change",
                      item.className,
                    )}
                  >
                    <td className="px-gutter-md py-gutter-md font-body text-body-md text-on-surface-variant whitespace-nowrap">
                      {item.area}
                    </td>
                    <td className="px-gutter-md py-gutter-md font-title text-title-md text-on-surface">
                      {item.item}
                    </td>
                    <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                      <Badge tone={item.statusTone}>{item.status}</Badge>
                    </td>
                    <td className="px-gutter-md py-gutter-md font-title text-title-md text-on-surface text-right tabular-nums whitespace-nowrap">
                      {item.score}
                    </td>
                    <td className="px-gutter-md py-gutter-md font-body text-body-sm text-on-surface-variant text-right tabular-nums whitespace-nowrap">
                      {item.submittedAt}
                    </td>
                    <td className="px-gutter-md py-gutter-md text-right whitespace-nowrap">
                      <DialogButton
                        dialog="evidence-detail"
                        className="font-label text-label-lg text-primary hover:underline"
                      >
                        상세 보기
                      </DialogButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
      <aside
        aria-label="상세 및 증빙 제출 패널"
        className="w-[400px] shrink-0 bg-surface-container-lowest border-l border-outline-variant/40 p-gutter-lg flex flex-col justify-between gap-gutter-lg"
      >
        <div id="pane-detail" className="flex flex-col gap-gutter-lg">
          <div className="flex items-start justify-between gap-gutter-sm pb-gutter-md border-b border-outline-variant/40">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface-variant">
                증빙 상세 정보
              </span>
              <h2 id="detail-title" className="font-headline text-headline-lg text-on-surface">
                정보처리기능사 자격증 사본
              </h2>
            </div>
            <button
              type="button"
              aria-label="새 증빙 제출로 전환"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full text-primary bg-primary-soft hover:bg-primary-soft/80 transition-colors duration-state-change shrink-0"
            >
              <Icon name="add" className="text-[20px]" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-gutter-md bg-surface-container-low rounded-lg p-gutter-md">
            {evidenceMeta.map((item) => (
              <div key={item.caption}>
                <div className="font-label text-label-md text-on-surface-variant">
                  {item.caption}
                </div>
                <div id={item.id} className={cn("mt-0.5", item.className)}>
                  {item.content}
                </div>
              </div>
            ))}
          </div>
          <div className="rounded-lg bg-warning-container/70 p-gutter-md flex flex-col gap-gutter-xs">
            <div className="flex items-center gap-gutter-xs text-on-warning-container">
              <Icon name="info" className="text-[18px]" />
              <span className="font-label text-label-lg">담당 교사 보완 요청 사유</span>
            </div>
            <p className="font-body text-body-md text-on-warning-container leading-relaxed">
              첨부된 이미지 하단의 자격번호 및 발급일자가 흐리게 촬영되었습니다. 선명한 PDF 또는
              고해상도 스캔본으로 재제출해 주세요. (심사자: 박지훈 정담임)
            </p>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface-variant">첨부 증빙 파일</span>
            <div className="flex items-center justify-between gap-gutter-sm p-gutter-md rounded-md bg-surface-container-low">
              <div className="flex items-center gap-gutter-sm min-w-0">
                <div className="w-8 h-8 rounded-sm bg-primary-soft text-primary flex items-center justify-center shrink-0">
                  <Icon name="description" className="text-[18px]" />
                </div>
                <div className="min-w-0">
                  <div className="font-body text-body-md text-on-surface truncate">
                    정보처리기능사_김서연.jpg
                  </div>
                  <div className="font-label text-label-md text-on-surface-variant tabular-nums">
                    1.4 MB
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="font-label text-label-md text-primary hover:underline shrink-0"
              >
                미리보기
              </button>
            </div>
          </div>
          <div className="flex items-center gap-gutter-sm pt-gutter-md border-t border-outline-variant/40">
            <Button variant="neutral" size="compact" className="flex-1">
              증빙 재제출
            </Button>
            <button
              type="button"
              className="inline-flex items-center justify-center px-gutter-md py-gutter-sm min-h-10 rounded-md bg-surface-container text-on-surface font-label hover:bg-surface-container-high transition-colors duration-state-change"
            >
              <span className="font-label text-label-lg">이의신청</span>
            </button>
          </div>
        </div>
        <div id="pane-submit" hidden className="flex flex-col gap-gutter-lg">
          <div className="flex items-start justify-between gap-gutter-sm pb-gutter-md border-b border-outline-variant/40">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-primary">신규 증빙 등록</span>
              <h2 className="font-headline text-headline-lg text-on-surface">증빙 자료 제출</h2>
            </div>
            <button
              type="button"
              aria-label="상세 보기로 돌아가기"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface-variant hover:bg-surface-container-low"
            >
              <Icon name="close" className="text-[20px]" />
            </button>
          </div>
          <ol aria-label="제출 단계" className="grid grid-cols-3 gap-gutter-xs">
            {submitSteps.map((item) => (
              <li key={item.label} className="flex flex-col gap-gutter-xs">
                <div className="flex items-center gap-gutter-xs">{item.content}</div>
                <span className={cn("font-label text-label-md", item.className)}>{item.label}</span>
              </li>
            ))}
          </ol>
          <StaticForm className="flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="f-area" className="font-label text-label-md text-on-surface">
                인증 영역
              </label>
              <select
                id="f-area"
                className="w-full rounded-md border border-outline-variant/50 bg-surface-container-low px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-primary focus:ring-primary"
              >
                <option>전공·직무 역량 (최대 250점)</option>
                <option>외국어·글로벌 (최대 150점)</option>
                <option>인성·봉사 (최대 200점)</option>
                <option>독서·인문 (최대 150점)</option>
                <option>기초학력·자기계발 (최대 150점)</option>
              </select>
              <span className="font-body text-body-sm text-on-surface-variant">
                해당 실적이 속하는 공식 영역을 선택하세요.
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="f-title" className="font-label text-label-md text-on-surface">
                증빙 항목명
              </label>
              <input
                id="f-title"
                type="text"
                defaultValue="정보처리기능사 자격증 사본"
                className="w-full rounded-md border border-outline-variant/50 bg-surface-container-low px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-primary focus:ring-primary"
              />
              <span className="font-body text-body-sm text-on-surface-variant">
                자격증·대회명 등 공식 명칭을 입력하세요.
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="f-file" className="font-label text-label-md text-on-surface">
                증빙 파일 첨부
              </label>
              <div className="border border-dashed border-outline-variant rounded-md bg-surface-container-low p-gutter-md text-center flex flex-col items-center gap-gutter-xs">
                <Icon name="cloud_upload" className="text-[24px] text-primary" />
                <span className="font-body text-body-sm text-on-surface">
                  PDF, JPG, PNG (최대 10MB)
                </span>
                <input id="f-file" type="file" className="sr-only" />
              </div>
              <span className="font-body text-body-sm text-on-surface-variant">
                성명과 발급일이 식별되도록 첨부해 주세요.
              </span>
            </div>
            <div className="flex items-center gap-gutter-sm pt-gutter-sm">
              <button
                type="button"
                className="px-gutter-md py-gutter-sm min-h-10 rounded-md bg-surface-container text-on-surface font-label text-label-lg hover:bg-surface-container-high"
              >
                취소
              </button>
              <Button variant="neutral" size="compact" type="submit" className="flex-1">
                제출 완료
              </Button>
            </div>
          </StaticForm>
        </div>
        <div className="rounded-lg bg-info-container/60 p-gutter-md flex items-start gap-gutter-sm">
          <Icon name="schedule" className="text-[18px] text-info mt-0.5" />
          <p className="font-body text-body-sm text-on-info-container">
            2026 학년도 2학기 정기 인증 심사 마감까지 <strong>12일</strong> 남았습니다.
          </p>
        </div>
      </aside>
    </div>
  );
}

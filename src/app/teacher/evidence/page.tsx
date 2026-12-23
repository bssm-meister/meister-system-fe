import type { Metadata } from "next";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { RadioCard } from "@/components/ui/radio-card";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "증빙 심사" };

const columns = [
  { caption: "제출일", className: "px-gutter-xs whitespace-nowrap" },
  { caption: "학생", className: "px-gutter-xs whitespace-nowrap" },
  { caption: "영역 / 항목", className: "px-gutter-xs whitespace-nowrap" },
  { caption: "제목", className: "px-gutter-xs" },
  { caption: "권장", className: "px-gutter-xs text-right whitespace-nowrap" },
  { caption: "상태", className: "pl-gutter-xs pr-gutter-md whitespace-nowrap" },
];

const rows: Array<{
  checked?: boolean;
  ariaLabel: string;
  submittedAt: string;
  student: string;
  area: string;
  title: string;
  suggested: string;
  status: string;
  statusTone: BadgeTone;
  ariaSelected?: boolean;
  className: string;
}> = [
  {
    checked: true,
    ariaLabel: "김민준 선택",
    submittedAt: "11.20",
    student: "김민준 2107",
    area: "외국어 능력 / 공인 어학",
    title: "TOEIC 성적표 (2회차)",
    suggested: "35",
    status: "제출완료",
    statusTone: "pending",
    ariaSelected: true,
    className: "bg-primary-soft/50",
  },
  {
    checked: true,
    ariaLabel: "정우진 선택",
    submittedAt: "11.19",
    student: "정우진 2104",
    area: "전문기술역량 / 자격증",
    title: "리눅스마스터 2급",
    suggested: "30",
    status: "제출완료",
    statusTone: "pending",
    className: "hover:bg-surface-container-low/50",
  },
  {
    ariaLabel: "한소희 선택",
    submittedAt: "11.18",
    student: "한소희 2112",
    area: "전문기술역량 / 대회",
    title: "교내 해커톤 장려상",
    suggested: "20",
    status: "검토중",
    statusTone: "info",
    className: "hover:bg-surface-container-low/50",
  },
  {
    ariaLabel: "오태민 선택",
    submittedAt: "11.18",
    student: "오태민 2119",
    area: "인문학적 소양 / 독서",
    title: "4분기 독서 감상문",
    suggested: "15",
    status: "제출완료",
    statusTone: "pending",
    className: "hover:bg-surface-container-low/50",
  },
  {
    ariaLabel: "박서준 선택",
    submittedAt: "11.17",
    student: "박서준 2108",
    area: "전문기술역량 / 자격증",
    title: "정보처리기능사",
    suggested: "40",
    status: "제출완료",
    statusTone: "pending",
    className: "hover:bg-surface-container-low/50",
  },
  {
    ariaLabel: "최유진 선택",
    submittedAt: "11.16",
    student: "최유진 2115",
    area: "외국어 능력 / 공인 어학",
    title: "TOEIC Speaking IM3",
    suggested: "30",
    status: "검토중",
    statusTone: "info",
    className: "hover:bg-surface-container-low/50",
  },
  {
    ariaLabel: "강민서 선택",
    submittedAt: "11.15",
    student: "강민서 2102",
    area: "전문기술역량 / 프로젝트",
    title: "교내 캡스톤 프로젝트",
    suggested: "35",
    status: "제출완료",
    statusTone: "pending",
    className: "hover:bg-surface-container-low/50",
  },
  {
    ariaLabel: "이도현 선택",
    submittedAt: "11.14",
    student: "이도현 2110",
    area: "인성/직업의식 / 교내 활동",
    title: "학생회 홍보부 활동",
    suggested: "15",
    status: "검토중",
    statusTone: "info",
    className: "hover:bg-surface-container-low/50",
  },
  {
    ariaLabel: "윤채원 선택",
    submittedAt: "11.13",
    student: "윤채원 2118",
    area: "인문학적 소양 / 인문",
    title: "인문학 특강 소감문",
    suggested: "10",
    status: "제출완료",
    statusTone: "pending",
    className: "hover:bg-surface-container-low/50",
  },
  {
    ariaLabel: "배준혁 선택",
    submittedAt: "11.12",
    student: "배준혁 2109",
    area: "기초학력 / 교과",
    title: "수학 경시대회 장려",
    suggested: "20",
    status: "제출완료",
    statusTone: "pending",
    className: "hover:bg-surface-container-low/50",
  },
];

export default function TeacherEvidencePage() {
  return (
    <div className="flex-1 flex min-w-0">
      <main className="flex-1 min-w-0 p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-col gap-gutter-sm">
          <nav
            aria-label="경로"
            className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant"
          >
            <span>교사</span>
            <span aria-hidden="true">›</span>
            <span className="text-on-surface">증빙 심사</span>
          </nav>
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h1 className="font-headline text-headline-lg text-on-surface">증빙 심사</h1>
            <div className="flex flex-wrap items-center gap-gutter-xs">
              <Button variant="secondary" size="sm" label="md" dialog="volunteer-import">
                Excel 업로드 (위임)
              </Button>
              <Button
                variant="secondary"
                size="sm"
                label="md"
                dialog="temp-item-create"
                className="gap-gutter-xs"
              >
                <Icon name="note_add" className="text-[16px] text-primary" />
                임시 항목
              </Button>
              <Button
                variant="secondary"
                size="sm"
                label="md"
                dialog="record-register"
                className="gap-gutter-xs"
              >
                <Icon name="add" className="text-[16px] text-primary" />
                임의 실적 등록
              </Button>
            </div>
          </div>
          <SegmentedTabs
            label="심사 상태 탭"
            className="self-start"
            items={[
              { label: "심사 대기 12" },
              { label: "이의신청 3" },
              { label: "완료" },
              { label: "일괄 확정·심의" },
            ]}
          />
        </div>
        <section aria-label="심사 목록 필터" className="flex flex-wrap items-center gap-gutter-xs">
          <select
            aria-label="학급 필터"
            className="px-gutter-sm py-gutter-xs rounded-md border-0 bg-surface-container-lowest font-body text-body-sm text-on-surface focus:ring-2 focus:ring-primary/40"
            defaultValue="학급 2학년 1반"
          >
            <option>학급 2학년 1반</option>
            <option>전체 학급</option>
          </select>
          <select
            aria-label="인증 영역 필터"
            className="px-gutter-sm py-gutter-xs rounded-md border-0 bg-surface-container-lowest font-body text-body-sm text-on-surface focus:ring-2 focus:ring-primary/40"
            defaultValue="인증 영역 전체 영역"
          >
            <option>인증 영역 전체 영역</option>
            <option>전문기술역량</option>
            <option>외국어 능력</option>
            <option>인문학적 소양</option>
            <option>인성/직업의식</option>
            <option>기초학력</option>
          </select>
          <select
            aria-label="상태 필터"
            className="px-gutter-sm py-gutter-xs rounded-md border-0 bg-surface-container-lowest font-body text-body-sm text-on-surface focus:ring-2 focus:ring-primary/40"
            defaultValue="상태 제출완료·검토중"
          >
            <option>상태 제출완료·검토중</option>
            <option>제출완료</option>
            <option>검토중</option>
          </select>
          <div className="relative flex-1 min-w-[160px]">
            <Icon
              name="search"
              className="text-[16px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
            />
            <input
              type="search"
              placeholder="학생 이름·제목"
              aria-label="학생 이름·제목 검색"
              className="w-full pl-8 pr-gutter-sm py-gutter-xs rounded-md border-0 bg-surface-container-lowest font-body text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:ring-2 focus:ring-primary/40"
            />
          </div>
        </section>
        <section
          aria-label="심사 대기 목록"
          className="bg-surface-container-lowest rounded-lg overflow-hidden"
        >
          <div>
            <table className="w-full border-collapse text-left">
              <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                <tr>
                  <th scope="col" className="pl-gutter-md pr-gutter-xs py-gutter-sm w-8">
                    <input
                      type="checkbox"
                      aria-label="전체 선택"
                      className="rounded border-outline-variant text-primary focus:ring-primary"
                    />
                  </th>
                  {columns.map((item) => (
                    <th
                      key={item.caption}
                      scope="col"
                      className={cn(
                        "py-gutter-sm font-label text-label-md text-on-surface-variant",
                        item.className,
                      )}
                    >
                      {item.caption}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30">
                {rows.map((item) => (
                  <tr
                    key={item.ariaLabel}
                    aria-selected={item.ariaSelected}
                    className={item.className}
                  >
                    <td className="pl-gutter-md pr-gutter-xs py-gutter-sm">
                      <input
                        type="checkbox"
                        defaultChecked={item.checked}
                        aria-label={item.ariaLabel}
                        className="rounded border-outline-variant text-primary focus:ring-primary"
                      />
                    </td>
                    <td className="px-gutter-xs py-gutter-sm font-body text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap">
                      {item.submittedAt}
                    </td>
                    <td className="px-gutter-xs py-gutter-sm font-body text-body-sm text-on-surface whitespace-nowrap tabular-nums">
                      {item.student}
                    </td>
                    <td className="px-gutter-xs py-gutter-sm font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                      {item.area}
                    </td>
                    <td className="px-gutter-xs py-gutter-sm font-title text-title-md text-on-surface">
                      {item.title}
                    </td>
                    <td className="px-gutter-xs py-gutter-sm font-title text-title-md text-on-surface text-right tabular-nums whitespace-nowrap">
                      {item.suggested}
                    </td>
                    <td className="pl-gutter-xs pr-gutter-md py-gutter-sm whitespace-nowrap">
                      <Badge tone={item.statusTone}>{item.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <div
          role="region"
          aria-label="선택 항목 일괄 작업"
          className="rounded-full bg-primary-container text-on-primary-container px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-md"
        >
          <span className="font-title text-title-md tabular-nums">2 건 선택됨</span>
          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              className="px-gutter-md py-gutter-xs rounded-md font-label text-label-lg text-on-primary-container hover:bg-surface-container-lowest/20 transition-colors duration-state-change whitespace-nowrap"
            >
              재제출 요청
            </button>
            <button
              type="button"
              className="px-gutter-lg py-gutter-xs min-h-9 rounded-md bg-secondary-container text-on-secondary-container font-label text-label-lg hover:bg-secondary-container/80 transition-colors duration-state-change whitespace-nowrap"
            >
              권장 점수로 일괄 승인
            </button>
          </div>
        </div>
      </main>
      <aside
        aria-label="증빙 심사 상세 패널"
        className="w-[380px] shrink-0 bg-surface-container-lowest border-l border-outline-variant/40 p-gutter-lg flex flex-col justify-between gap-gutter-lg"
      >
        <div className="flex flex-col gap-gutter-lg">
          <div className="flex items-start justify-between gap-gutter-sm pb-gutter-md border-b border-outline-variant/40">
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <span className="font-label text-label-md text-on-surface-variant">증빙 심사</span>
              <h2 className="font-headline text-headline-md text-on-surface text-balance">
                김민준 2107의 TOEIC 성적표 (2회차)
              </h2>
            </div>
            <Badge tone="pending" className="shrink-0 whitespace-nowrap mt-1">
              제출완료
            </Badge>
          </div>
          <div className="rounded-lg bg-surface-container-low p-gutter-md flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm min-w-0">
                <div className="w-8 h-8 rounded-sm bg-primary-soft text-primary flex items-center justify-center shrink-0">
                  <Icon name="description" className="text-[18px]" />
                </div>
                <div className="min-w-0">
                  <div className="font-title text-title-md text-on-surface">TOEIC_2회차.pdf</div>
                  <div className="font-label text-label-md text-on-surface-variant tabular-nums">
                    1.1 MB · 미리보기
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="font-label text-label-md text-primary hover:underline shrink-0 whitespace-nowrap"
              >
                열기
              </button>
            </div>
            <div className="h-28 rounded-md bg-surface-container-lowest border border-outline-variant/40 flex flex-col items-center justify-center gap-gutter-xs text-on-surface-variant">
              <Icon name="picture_as_pdf" className="text-[28px] text-primary" />
              <span className="font-label text-label-md">TOEIC 성적표 문서 미리보기</span>
            </div>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="review-score" className="font-label text-label-md text-on-surface">
              인정 점수 (권장 35)
            </label>
            <div className="flex items-center gap-gutter-sm">
              <input
                id="review-score"
                type="number"
                defaultValue="35"
                className="w-28 px-gutter-md py-gutter-sm min-h-10 rounded-md border-0 bg-surface-container-low font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:ring-2 focus:ring-primary/40"
              />
              <Button variant="tonal" size="compact" label="md" className="flex-1 gap-gutter-xs">
                <Icon name="smart_toy" className="text-[16px]" />
                AI 초안 보기
              </Button>
            </div>
          </div>
          <div
            role="note"
            className="rounded-lg bg-info-container/60 p-gutter-md flex items-start gap-gutter-sm"
          >
            <Icon name="smart_toy" className="text-[18px] text-info mt-0.5 shrink-0" />
            <p className="font-body text-body-sm text-on-info-container text-pretty tabular-nums">
              AI 심사 초안 · 총점 785점은 3구간(750–849)으로 35점이 권장됩니다.
            </p>
          </div>
          <fieldset className="flex flex-col gap-gutter-xs">
            <legend className="font-label text-label-md text-on-surface mb-1">심사 판정</legend>
            <div className="grid grid-cols-3 gap-gutter-xs">
              <RadioCard name="decision" value="approve" label="승인" size="sm" defaultChecked />
              <RadioCard name="decision" value="reject" label="반려" size="sm" />
              <RadioCard name="decision" value="resubmit" label="재제출 요청" size="sm" />
            </div>
          </fieldset>
        </div>
        <div className="flex items-center gap-gutter-sm pt-gutter-md border-t border-outline-variant/40">
          <Button variant="secondary" size="compact">
            다음 증빙
          </Button>
          <Button variant="primary" size="compact" className="flex-1 gap-gutter-xs">
            <Icon name="check" className="text-[18px]" />
            <span className="font-label text-label-lg tabular-nums">35점 승인</span>
          </Button>
        </div>
      </aside>
    </div>
  );
}

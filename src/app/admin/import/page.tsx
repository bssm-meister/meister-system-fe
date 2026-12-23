import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "NEIS·일괄 등록" };

const columns: Array<{ caption: string; className?: string }> = [
  { caption: "번호" },
  { caption: "이름" },
  { caption: "학번" },
  { caption: "NEIS 고유 키" },
  { caption: "등록 상태", className: "text-right" },
];

const rows = [
  { no: "01", name: "강민서", studentNo: "2101", neisKey: "NEIS-2026-2101" },
  { no: "04", name: "정우진", studentNo: "2104", neisKey: "NEIS-2026-2104" },
  { no: "07", name: "김민준", studentNo: "2107", neisKey: "NEIS-2026-2107" },
  { no: "12", name: "한소희", studentNo: "2112", neisKey: "NEIS-2026-2112" },
];

const columns2: Array<{ caption: string; className?: string }> = [
  { caption: "파일" },
  { caption: "종류" },
  { caption: "처리", className: "text-right" },
  { caption: "오류", className: "text-right" },
  { caption: "상태", className: "text-right" },
];

const templates: Array<{ id: string; content: React.ReactNode }> = [
  {
    id: "items-1",
    content: <span className="font-body text-body-md text-on-surface">학생 명단 양식</span>,
  },
  {
    id: "items-2",
    content: (
      <div className="flex flex-col min-w-0">
        <span className="font-body text-body-md text-on-surface">교사 명단 양식</span>
        <span className="font-label text-label-md text-on-surface-variant">
          이름·이메일·직책·담임 학급
        </span>
      </div>
    ),
  },
  {
    id: "items-3",
    content: <span className="font-body text-body-md text-on-surface">봉사시간 1365 양식</span>,
  },
  {
    id: "items-4",
    content: <span className="font-body text-body-md text-on-surface">NEIS 양식</span>,
  },
];

export default function AdminImportPage() {
  return (
    <main className="flex-1 min-w-0 p-gutter-lg flex flex-col gap-gutter-lg">
      <div className="flex flex-col gap-gutter-sm">
        <nav
          aria-label="경로"
          className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant"
        >
          <span>관리자</span>
          <span aria-hidden="true">›</span>
          <span className="text-on-surface">NEIS·일괄 등록</span>
        </nav>
        <div className="flex flex-wrap items-center gap-gutter-md">
          <h1 className="font-headline text-headline-lg text-on-surface">NEIS·일괄 등록</h1>
          <SegmentedTabs
            label="등록 방식"
            size="lg"
            items={[
              { label: "NEIS 연동" },
              { label: "학생·교사 Excel" },
              { label: "봉사시간 Excel" },
            ]}
          />
        </div>
      </div>
      <section
        aria-label="NEIS 학급 조회"
        className="bg-surface-container-lowest rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
      >
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <h2 className="font-headline text-headline-md text-on-surface">NEIS 학급 조회</h2>
          <span className="font-label text-label-md text-on-surface-variant tabular-nums">
            총 32명 조회됨
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <select
            aria-label="학교 선택"
            className="min-h-10 pl-gutter-md pr-gutter-xl py-gutter-xs rounded-md border border-outline-variant/50 bg-surface-container-low font-label text-label-lg text-on-surface focus:outline-hidden focus:ring-2 focus:ring-primary/40"
            defaultValue="부산소프트웨어마이스터고"
          >
            <option>부산소프트웨어마이스터고</option>
          </select>
          <select
            aria-label="학년도 선택"
            className="min-h-10 pl-gutter-md pr-gutter-xl py-gutter-xs rounded-md border border-outline-variant/50 bg-surface-container-low font-label text-label-lg text-on-surface tabular-nums focus:outline-hidden focus:ring-2 focus:ring-primary/40"
            defaultValue="2026 학년도"
          >
            <option>2026 학년도</option>
            <option>2025 학년도</option>
          </select>
          <select
            aria-label="학년 선택"
            className="min-h-10 pl-gutter-md pr-gutter-xl py-gutter-xs rounded-md border border-outline-variant/50 bg-surface-container-low font-label text-label-lg text-on-surface focus:outline-hidden focus:ring-2 focus:ring-primary/40"
            defaultValue="2학년"
          >
            <option>1학년</option>
            <option>2학년</option>
            <option>3학년</option>
          </select>
          <select
            aria-label="반 선택"
            className="min-h-10 pl-gutter-md pr-gutter-xl py-gutter-xs rounded-md border border-outline-variant/50 bg-surface-container-low font-label text-label-lg text-on-surface focus:outline-hidden focus:ring-2 focus:ring-primary/40"
            defaultValue="1반"
          >
            <option>1반</option>
            <option>2반</option>
            <option>3반</option>
            <option>4반</option>
          </select>
          <Button variant="tonal" size="compact" dialog="neis-preview" className="gap-gutter-xs">
            <Icon name="search" className="text-[18px]" />
            조회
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
                      "px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant whitespace-nowrap",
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
                <tr key={item.no}>
                  <td className="px-gutter-md py-gutter-sm whitespace-nowrap">
                    <span className="font-body text-body-md text-on-surface-variant tabular-nums">
                      {item.no}
                    </span>
                  </td>
                  <td className="px-gutter-md py-gutter-sm whitespace-nowrap">
                    <span className="font-title text-title-md text-on-surface">{item.name}</span>
                  </td>
                  <td className="px-gutter-md py-gutter-sm whitespace-nowrap">
                    <span className="font-body text-body-md text-on-surface tabular-nums">
                      {item.studentNo}
                    </span>
                  </td>
                  <td className="px-gutter-md py-gutter-sm whitespace-nowrap">
                    <code className="font-mono text-label-md text-on-surface-variant tabular-nums">
                      {item.neisKey}
                    </code>
                  </td>
                  <td className="px-gutter-md py-gutter-sm text-right whitespace-nowrap">
                    <Badge tone="primary">신규 등록</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-xs">
          <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
            2학년 1반 전체 32명 중 상위 4명 미리보기
          </span>
          <Button
            variant="primary"
            size="md"
            dialog="batch-progress"
            className="gap-gutter-xs tabular-nums"
          >
            <Icon name="group_add" className="text-[18px]" />
            학급 학생 일괄 등록 (32명)
          </Button>
        </div>
      </section>
      <div className="grid grid-cols-3 gap-gutter-md items-stretch">
        <section
          aria-label="최근 배치 작업"
          className="col-span-2 h-full bg-surface-container-lowest rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-headline-md text-on-surface">최근 배치 작업</h2>
            <button
              type="button"
              className="inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-md text-primary hover:bg-primary-soft font-label text-label-md transition-colors duration-state-change whitespace-nowrap"
            >
              <Icon name="download" className="text-[16px]" />
              <span>에러 CSV 받기</span>
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                <tr>
                  {columns2.map((item) => (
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
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30">
                <tr>
                  <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                    <span className="font-title text-title-md text-on-surface">학생_2026.xlsx</span>
                  </td>
                  <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                    <span className="font-body text-body-md text-on-surface-variant">
                      학생 명단
                    </span>
                  </td>
                  <td className="px-gutter-sm py-gutter-sm text-right whitespace-nowrap">
                    <span className="font-body text-body-md text-on-surface tabular-nums">
                      412 / 412
                    </span>
                  </td>
                  <td className="px-gutter-sm py-gutter-sm text-right whitespace-nowrap">
                    <span className="font-body text-body-md text-on-surface-variant tabular-nums">
                      0
                    </span>
                  </td>
                  <td className="px-gutter-sm py-gutter-sm text-right whitespace-nowrap">
                    <Badge tone="success">완료</Badge>
                  </td>
                </tr>
                <tr>
                  <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                    <span className="font-title text-title-md text-on-surface">
                      교사_명단_2026.xlsx
                    </span>
                  </td>
                  <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                    <span className="font-body text-body-md text-on-surface-variant">
                      교사 명단
                    </span>
                  </td>
                  <td className="px-gutter-sm py-gutter-sm text-right whitespace-nowrap">
                    <span className="font-body text-body-md text-on-surface tabular-nums">
                      41 / 41
                    </span>
                  </td>
                  <td className="px-gutter-sm py-gutter-sm text-right whitespace-nowrap">
                    <span className="font-body text-body-md text-on-surface-variant tabular-nums">
                      0
                    </span>
                  </td>
                  <td className="px-gutter-sm py-gutter-sm text-right whitespace-nowrap">
                    <Badge tone="success">완료</Badge>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
        <section
          aria-label="양식 받기"
          className="h-full bg-surface-container-lowest rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md"
        >
          <div className="flex flex-col gap-gutter-sm">
            <h2 className="font-headline text-headline-md text-on-surface">양식 받기</h2>
            <ul className="divide-y divide-outline-variant/30">
              {templates.map((item) => (
                <li
                  key={item.id}
                  className="py-gutter-xs flex items-center justify-between gap-gutter-sm"
                >
                  {item.content}
                  <button
                    type="button"
                    className="px-gutter-sm py-1 rounded-md text-primary hover:bg-primary-soft font-label text-label-md shrink-0 whitespace-nowrap transition-colors duration-state-change"
                  >
                    양식 받기
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <Button
            variant="secondary"
            size="compact"
            dialog="volunteer-import"
            className="w-full gap-gutter-xs"
          >
            <Icon name="upload_file" className="text-[18px] text-primary" />
            Excel 파일 업로드
          </Button>
        </section>
      </div>
    </main>
  );
}

import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "봉사시간" };

const columns: Array<{ caption: string; className?: string }> = [
  { caption: "학생" },
  { caption: "누적 인정" },
  { caption: "목표 대비" },
  { caption: "이번 학기" },
  { caption: "대기" },
  { caption: "관리", className: "text-right" },
];

const rows: Array<{
  student: string;
  studentCaption: string;
  approved: string;
  width: string;
  id: string;
  clipPath: string;
  progressClass: string;
  ariaValuenow: number;
  ariaLabel: string;
  progressCaption: string;
  progressClass2: string;
  semester: string;
  waiting: React.ReactNode;
  actions: React.ReactNode;
}> = [
  {
    student: "김서연",
    studentCaption: "2114",
    approved: "62h",
    width: "88",
    id: "wave-clip-1",
    clipPath: "url(#wave-clip-1)",
    progressClass: "text-warning",
    ariaValuenow: 62,
    ariaLabel: "김서연 봉사시간 62 / 85시간",
    progressCaption: "62 / 85h",
    progressClass2: "text-on-surface-variant",
    semester: "14h",
    waiting: (
      <Badge tone="warning" className="tabular-nums">
        6h
      </Badge>
    ),
    actions: (
      <Button variant="tonal" size="sm" label="md" dialog="volunteer-review">
        이 학생 신청 심사
      </Button>
    ),
  },
  {
    student: "정우진",
    studentCaption: "2104",
    approved: "48h",
    width: "68",
    id: "wave-clip-2",
    clipPath: "url(#wave-clip-2)",
    progressClass: "text-warning",
    ariaValuenow: 48,
    ariaLabel: "정우진 봉사시간 48 / 85시간",
    progressCaption: "48 / 85h",
    progressClass2: "text-on-surface-variant",
    semester: "8h",
    waiting: (
      <Badge tone="warning" className="tabular-nums">
        4h
      </Badge>
    ),
    actions: (
      <Button variant="tonal" size="sm" label="md" dialog="volunteer-review">
        이 학생 신청 심사
      </Button>
    ),
  },
  {
    student: "김민준",
    studentCaption: "2107",
    approved: "92h",
    width: "120",
    id: "wave-clip-3",
    clipPath: "url(#wave-clip-3)",
    progressClass: "text-primary",
    ariaValuenow: 85,
    ariaLabel: "김민준 봉사시간 92 / 85시간",
    progressCaption: "92 / 85h",
    progressClass2: "text-primary",
    semester: "18h",
    waiting: <span className="font-body text-body-md text-on-surface-variant tabular-nums">—</span>,
    actions: (
      <Button variant="secondary" size="sm" label="md" dialog="volunteer-grant">
        봉사시간 직접 부여
      </Button>
    ),
  },
  {
    student: "한소희",
    studentCaption: "2112",
    approved: "74h",
    width: "104",
    id: "wave-clip-4",
    clipPath: "url(#wave-clip-4)",
    progressClass: "text-warning",
    ariaValuenow: 74,
    ariaLabel: "한소희 봉사시간 74 / 85시간",
    progressCaption: "74 / 85h",
    progressClass2: "text-on-surface-variant",
    semester: "12h",
    waiting: (
      <Badge tone="warning" className="tabular-nums">
        3h
      </Badge>
    ),
    actions: (
      <Button variant="tonal" size="sm" label="md" dialog="volunteer-review">
        이 학생 신청 심사
      </Button>
    ),
  },
  {
    student: "오태민",
    studentCaption: "2119",
    approved: "86h",
    width: "120",
    id: "wave-clip-5",
    clipPath: "url(#wave-clip-5)",
    progressClass: "text-primary",
    ariaValuenow: 85,
    ariaLabel: "오태민 봉사시간 86 / 85시간",
    progressCaption: "86 / 85h",
    progressClass2: "text-primary",
    semester: "16h",
    waiting: <span className="font-body text-body-md text-on-surface-variant tabular-nums">—</span>,
    actions: (
      <Button variant="secondary" size="sm" label="md" dialog="volunteer-grant">
        봉사시간 직접 부여
      </Button>
    ),
  },
  {
    student: "박서준",
    studentCaption: "2108",
    approved: "55h",
    width: "78",
    id: "wave-clip-6",
    clipPath: "url(#wave-clip-6)",
    progressClass: "text-warning",
    ariaValuenow: 55,
    ariaLabel: "박서준 봉사시간 55 / 85시간",
    progressCaption: "55 / 85h",
    progressClass2: "text-on-surface-variant",
    semester: "10h",
    waiting: (
      <Badge tone="warning" className="tabular-nums">
        2h
      </Badge>
    ),
    actions: (
      <Button variant="tonal" size="sm" label="md" dialog="volunteer-review">
        이 학생 신청 심사
      </Button>
    ),
  },
  {
    student: "최유진",
    studentCaption: "2115",
    approved: "104h",
    width: "120",
    id: "wave-clip-7",
    clipPath: "url(#wave-clip-7)",
    progressClass: "text-primary",
    ariaValuenow: 85,
    ariaLabel: "최유진 봉사시간 104 / 85시간",
    progressCaption: "104 / 85h",
    progressClass2: "text-primary",
    semester: "20h",
    waiting: <span className="font-body text-body-md text-on-surface-variant tabular-nums">—</span>,
    actions: (
      <Button variant="secondary" size="sm" label="md" dialog="volunteer-grant">
        봉사시간 직접 부여
      </Button>
    ),
  },
  {
    student: "강민서",
    studentCaption: "2102",
    approved: "79h",
    width: "112",
    id: "wave-clip-8",
    clipPath: "url(#wave-clip-8)",
    progressClass: "text-warning",
    ariaValuenow: 79,
    ariaLabel: "강민서 봉사시간 79 / 85시간",
    progressCaption: "79 / 85h",
    progressClass2: "text-on-surface-variant",
    semester: "15h",
    waiting: <span className="font-body text-body-md text-on-surface-variant tabular-nums">—</span>,
    actions: (
      <Button variant="secondary" size="sm" label="md" dialog="volunteer-grant">
        봉사시간 직접 부여
      </Button>
    ),
  },
];

export default function TeacherVolunteerPage() {
  return (
    <main className="flex-1 min-w-0 p-gutter-lg flex flex-col gap-gutter-lg">
      <div className="flex flex-col gap-gutter-sm">
        <nav
          aria-label="경로"
          className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant"
        >
          <span>교사</span>
          <span aria-hidden="true">›</span>
          <span className="text-on-surface">봉사시간</span>
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-md">
            <h1 className="font-headline text-headline-lg text-on-surface">봉사시간</h1>
            <SegmentedTabs
              label="봉사시간 관리 보기"
              size="lg"
              items={[
                { label: "학생별 누적" },
                { label: "신청 심사", count: "7" },
                { label: "직접 부여·징계 봉사" },
              ]}
            />
          </div>
          <Button variant="primary" size="md" dialog="volunteer-grant" className="gap-gutter-xs">
            <Icon name="group_add" className="text-[18px]" />
            봉사시간 일괄 부여
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm">
          <button
            id="filter-under-85"
            type="button"
            aria-pressed={false}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs min-h-9 rounded-md border border-outline-variant/50 bg-surface-container-lowest text-on-surface font-label text-label-lg hover:bg-surface-container transition-colors duration-state-change whitespace-nowrap"
          >
            <Icon name="filter_list" className="text-[18px] text-warning" />
            <span>85시간 미달만</span>
          </button>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <span className="font-label text-label-md text-on-surface-variant">
            2학년 1반 · 졸업 권장 기준 85h
          </span>
          <span
            id="visible-count"
            className="font-label text-label-md text-on-surface tabular-nums"
          >
            8명 표시
          </span>
        </div>
      </div>
      <section aria-label="학생별 누적 봉사시간">
        <div className="bg-surface-container-lowest rounded-lg overflow-hidden">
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
                <tr
                  key={item.student}
                  className="hover:bg-surface-container-low/40 transition-colors duration-state-change"
                >
                  <td className="px-gutter-md py-gutter-sm whitespace-nowrap">
                    <div className="flex items-center gap-gutter-sm">
                      <span className="font-body text-body-md font-medium text-on-surface">
                        {item.student}
                      </span>
                      <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                        {item.studentCaption}
                      </span>
                    </div>
                  </td>
                  <td className="px-gutter-md py-gutter-sm whitespace-nowrap">
                    <span className="font-body text-body-md font-medium text-on-surface tabular-nums">
                      {item.approved}
                    </span>
                  </td>
                  <td className="px-gutter-md py-gutter-sm whitespace-nowrap">
                    <div className="flex items-center gap-gutter-sm">
                      <div
                        role="progressbar"
                        aria-valuenow={item.ariaValuenow}
                        aria-valuemin={0}
                        aria-valuemax={85}
                        aria-label={item.ariaLabel}
                        className="w-28 h-3.5 flex items-center overflow-hidden shrink-0"
                      >
                        <svg
                          viewBox="0 0 120 14"
                          preserveAspectRatio="none"
                          className="w-28 h-3.5"
                          aria-hidden="true"
                        >
                          <defs>
                            <clipPath id={item.id}>
                              <rect x="0" y="0" width={item.width} height="14" />
                            </clipPath>
                          </defs>
                          <path
                            d="M0 7 Q 5 2, 10 7 T 20 7 T 30 7 T 40 7 T 50 7 T 60 7 T 70 7 T 80 7 T 90 7 T 100 7 T 110 7 T 120 7"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3.2"
                            strokeLinecap="round"
                            className="text-surface-container-highest"
                          />
                          <path
                            clipPath={item.clipPath}
                            d="M0 7 Q 5 2, 10 7 T 20 7 T 30 7 T 40 7 T 50 7 T 60 7 T 70 7 T 80 7 T 90 7 T 100 7 T 110 7 T 120 7"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3.2"
                            strokeLinecap="round"
                            className={item.progressClass}
                          />
                        </svg>
                      </div>
                      <span
                        className={cn("font-label text-label-md tabular-nums", item.progressClass2)}
                      >
                        {item.progressCaption}
                      </span>
                    </div>
                  </td>
                  <td className="px-gutter-md py-gutter-sm whitespace-nowrap">
                    <span className="font-body text-body-md text-on-surface-variant tabular-nums">
                      {item.semester}
                    </span>
                  </td>
                  <td className="px-gutter-md py-gutter-sm whitespace-nowrap">{item.waiting}</td>
                  <td className="px-gutter-md py-gutter-sm text-right whitespace-nowrap">
                    {item.actions}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

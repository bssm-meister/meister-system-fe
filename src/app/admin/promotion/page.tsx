import type { Metadata } from "next";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogButton } from "@/components/dialogs/dialog-button";
import { Icon } from "@/components/ui/icon";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "진급·졸업" };

const columns = [
  { caption: "학생 고유 키" },
  { caption: "이름" },
  { caption: "2026 학적" },
  { caption: "2027 반편성" },
  { caption: "판정" },
];

const rows: Array<{
  student: string;
  name: string;
  current: string;
  currentClass?: string;
  classNo: string;
  classNoClass: string;
  verdict: string;
  verdictTone: BadgeTone;
}> = [
  {
    student: "STU-2025-014",
    name: "이준혁",
    current: "1학년 2반 08번",
    currentClass: "tabular-nums",
    classNo: "2학년 1반 05번",
    classNoClass: "text-on-surface tabular-nums",
    verdict: "전입",
    verdictTone: "info",
  },
  {
    student: "STU-2025-089",
    name: "박하은",
    current: "1학년 4반 19번",
    currentClass: "tabular-nums",
    classNo: "—",
    classNoClass: "text-on-surface-variant",
    verdict: "전출",
    verdictTone: "warning",
  },
  {
    student: "STU-2024-032",
    name: "정우진",
    current: "2학년 1반 04번",
    currentClass: "tabular-nums",
    classNo: "2학년 1반 04번",
    classNoClass: "text-on-surface tabular-nums",
    verdict: "유급",
    verdictTone: "error",
  },
  {
    student: "STU-2024-067",
    name: "송민재",
    current: "2학년 3반 11번",
    currentClass: "tabular-nums",
    classNo: "—",
    classNoClass: "text-on-surface-variant",
    verdict: "휴학",
    verdictTone: "warning",
  },
  {
    student: "STU-2025-102",
    name: "한지우",
    current: "—",
    classNo: "2학년 2반 17번",
    classNoClass: "text-on-surface tabular-nums",
    verdict: "전입",
    verdictTone: "info",
  },
  {
    student: "STU-2024-045",
    name: "윤서아",
    current: "2학년 2반 03번",
    currentClass: "tabular-nums",
    classNo: "미지정",
    classNoClass: "text-error",
    verdict: "매칭 누락",
    verdictTone: "error",
  },
  {
    student: "STU-2025-058",
    name: "강태오",
    current: "1학년 1반 15번",
    currentClass: "tabular-nums",
    classNo: "—",
    classNoClass: "text-on-surface-variant",
    verdict: "전출",
    verdictTone: "warning",
  },
  {
    student: "STU-2024-091",
    name: "조예린",
    current: "2학년 4반 21번",
    currentClass: "tabular-nums",
    classNo: "미지정",
    classNoClass: "text-error",
    verdict: "매칭 누락",
    verdictTone: "error",
  },
];

export default function AdminPromotionPage() {
  return (
    <main className="flex-1 min-w-0 p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex flex-col gap-gutter-sm">
        <nav
          aria-label="경로"
          className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant"
        >
          <span>관리자</span>
          <span aria-hidden="true">›</span>
          <span className="text-on-surface">진급·졸업</span>
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-md">
            <h1 className="font-headline text-headline-lg text-on-surface">진급·졸업</h1>
            <SegmentedTabs
              label="진급·졸업 단계"
              size="sm"
              defaultIndex={2}
              items={[
                { label: "1. 진급 준비" },
                { label: "2. 반편성 매칭" },
                { label: "3. 변동자 검수" },
                { label: "4. 권한 재배정 · 확정" },
              ]}
            />
          </div>
          <Button
            variant="secondary"
            size="compact"
            dialog="graduate-cleanup"
            className="gap-gutter-xs"
          >
            <Icon name="inventory_2" className="text-[18px] text-primary" />
            졸업생 보관·최종 인증
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-gutter-sm">
        <span className="inline-flex items-center px-gutter-md py-gutter-xs rounded-sm bg-success-container text-on-success-container font-label text-label-md tabular-nums">
          정상 진급 271
        </span>
        <span className="inline-flex items-center px-gutter-md py-gutter-xs rounded-sm bg-info-container text-on-info-container font-label text-label-md tabular-nums">
          전입 3
        </span>
        <span className="inline-flex items-center px-gutter-md py-gutter-xs rounded-sm bg-warning-container text-on-warning-container font-label text-label-md tabular-nums">
          전출·자퇴·휴학 5
        </span>
        <span className="inline-flex items-center px-gutter-md py-gutter-xs rounded-sm bg-error-container text-on-error-container font-label text-label-md tabular-nums">
          유급 1
        </span>
        <span className="inline-flex items-center px-gutter-md py-gutter-xs rounded-sm bg-serenity/30 text-on-serenity font-label text-label-md tabular-nums">
          3학년 졸업 92
        </span>
      </div>
      <section aria-label="학적 변동자 검수 목록">
        <div className="bg-surface-container-lowest rounded-lg overflow-hidden">
          <table className="w-full border-collapse text-left">
            <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
              <tr>
                {columns.map((item) => (
                  <th
                    key={item.caption}
                    scope="col"
                    className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant whitespace-nowrap"
                  >
                    {item.caption}
                  </th>
                ))}
                <th
                  scope="col"
                  className="px-gutter-md py-gutter-sm text-right font-label text-label-md text-on-surface-variant whitespace-nowrap"
                >
                  <span className="sr-only">상세 검수</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {rows.map((item) => (
                <tr
                  key={item.student}
                  className="hover:bg-surface-container-low/40 transition-colors duration-state-change"
                >
                  <td className="px-gutter-md py-gutter-sm whitespace-nowrap">
                    <code className="font-mono text-label-md text-on-surface-variant tabular-nums">
                      {item.student}
                    </code>
                  </td>
                  <td className="px-gutter-md py-gutter-sm whitespace-nowrap">
                    <span className="font-title text-title-md text-on-surface">{item.name}</span>
                  </td>
                  <td className="px-gutter-md py-gutter-sm whitespace-nowrap">
                    <span
                      className={cn(
                        "font-body text-body-md text-on-surface-variant",
                        item.currentClass,
                      )}
                    >
                      {item.current}
                    </span>
                  </td>
                  <td className="px-gutter-md py-gutter-sm whitespace-nowrap">
                    <span className={cn("font-body text-body-md", item.classNoClass)}>
                      {item.classNo}
                    </span>
                  </td>
                  <td className="px-gutter-md py-gutter-sm whitespace-nowrap">
                    <Badge tone={item.verdictTone}>{item.verdict}</Badge>
                  </td>
                  <td className="px-gutter-md py-gutter-sm text-right whitespace-nowrap">
                    <DialogButton
                      dialog="promotion-detail"
                      className="px-gutter-sm py-1 rounded-md text-primary hover:bg-primary-soft font-label text-label-md transition-colors duration-state-change"
                    >
                      상세 검수
                    </DialogButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div
          role="note"
          className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-warning-container/60 text-on-warning-container"
        >
          <Icon name="warning" className="text-[18px] text-warning shrink-0" />
          <span className="font-body text-body-sm">3학년 1반 정담임 미지정 (4단계)</span>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <Button variant="secondary" size="md">
            이전 단계
          </Button>
          <Button variant="primary" size="md">
            다음 단계
          </Button>
        </div>
      </div>
    </main>
  );
}

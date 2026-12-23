import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

const items: Array<{ caption: string; content: React.ReactNode; className?: string }> = [
  {
    caption: "영역",
    content: <span className="font-label text-label-lg text-on-surface">외국어 능력</span>,
  },
  {
    caption: "항목",
    content: <span className="font-label text-label-lg text-on-surface">공인 어학</span>,
  },
  {
    caption: "제출일",
    content: (
      <span className="font-label text-label-lg text-on-surface tabular-nums">2026.11.21</span>
    ),
  },
  {
    caption: "상태",
    content: (
      <Badge tone="success" className="tabular-nums">
        3 · 인정완료
      </Badge>
    ),
    className: "items-start gap-gutter-xs",
  },
  {
    caption: "인정 점수",
    content: <span className="font-title text-title-md text-primary tabular-nums">35점</span>,
  },
  {
    caption: "심사 교사",
    content: <span className="font-label text-label-lg text-on-surface">이서연</span>,
  },
];

const items2 = [
  {
    value: "1",
    className: "bg-surface-container text-on-surface",
    label: "제출",
    className2: "text-on-surface",
    caption: "2026.11.21 14:12",
  },
  {
    value: "2",
    className: "bg-info-container text-on-info-container",
    label: "심사 중",
    className2: "text-on-surface",
    caption: "2026.11.22 09:30",
  },
  {
    value: "3",
    className: "bg-success text-on-success",
    label: "인정완료",
    className2: "text-success",
    caption: "2026.11.22 15:40 · 이서연",
  },
];

export default function EvidenceDetailDialog() {
  return (
    <DialogFrame
      labelledBy="sub-detail-title"
      describedBy="sub-detail-desc"
      className="max-w-[760px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="sub-detail-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            증빙 상세
          </h1>
          <p
            id="sub-detail-desc"
            className="font-body text-body-md text-on-surface-variant text-pretty"
          >
            TOEIC 성적표 (2회차)
          </p>
        </div>
        <DialogCloseButton
          aria-label="닫기"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full text-on-surface-variant hover:bg-surface-container-highest transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary shrink-0"
        >
          <Icon name="close" className="text-[20px]" />
        </DialogCloseButton>
      </header>
      <div className="grid grid-cols-12 gap-gutter-lg items-stretch">
        <div className="col-span-5 rounded-md bg-surface-container-low p-gutter-md flex flex-col justify-between gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-outline-variant/30">
            <div className="flex items-center gap-gutter-xs min-w-0">
              <Icon name="picture_as_pdf" className="text-[18px] text-error shrink-0" />
              <span className="font-label text-label-md text-on-surface truncate">
                TOEIC_2회차.pdf
              </span>
            </div>
            <span className="font-label text-label-sm text-on-surface-variant tabular-nums shrink-0">
              1 / 1
            </span>
          </div>
          <div className="flex-1 flex flex-col justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs border-b border-outline-variant/40 pb-gutter-sm">
              <span className="font-label text-label-sm text-primary">
                ETS OFFICIAL SCORE REPORT
              </span>
              <span className="font-title text-title-md text-on-surface">
                TOEIC Listening & Reading
              </span>
              <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                응시일 2026.11.15
              </span>
            </div>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <div className="flex flex-col">
                <span className="font-label text-label-sm text-on-surface-variant">LC / RC</span>
                <span className="font-label text-label-lg text-on-surface tabular-nums">
                  465 / 425
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-label text-label-sm text-on-primary-soft">TOTAL</span>
                <span className="font-title text-title-lg text-on-primary-soft tabular-nums">
                  890
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between pt-gutter-xs border-t border-outline-variant/30">
              <span className="font-label text-label-sm text-on-surface-variant">
                김서연 · 2학년 1반
              </span>
              <Icon name="verified" className="text-[18px] text-success" />
            </div>
          </div>
        </div>
        <div className="col-span-7 flex flex-col gap-gutter-md">
          <div className="grid grid-cols-2 gap-x-gutter-md gap-y-gutter-sm">
            {items.map((item) => (
              <div key={item.caption} className={cn("flex flex-col", item.className)}>
                <span className="font-label text-label-md text-on-surface-variant">
                  {item.caption}
                </span>
                {item.content}
              </div>
            ))}
          </div>
          <div className="pt-gutter-md border-t border-outline-variant/40 flex flex-col gap-gutter-sm">
            <span className="font-label text-label-md text-on-surface">진행 이력</span>
            <ol className="flex flex-col gap-gutter-sm">
              {items2.map((item) => (
                <li key={item.value} className="flex items-start gap-gutter-sm">
                  <span
                    className={cn(
                      "w-6 h-6 rounded-full flex items-center justify-center font-label text-label-md tabular-nums shrink-0",
                      item.className,
                    )}
                  >
                    {item.value}
                  </span>
                  <div className="flex-1 flex items-center justify-between gap-gutter-sm min-h-6">
                    <span className={cn("font-label text-label-lg", item.className2)}>
                      {item.label}
                    </span>
                    <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                      {item.caption}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
      <footer className="flex items-center justify-end pt-gutter-xs">
        <Button variant="text" size="compact" pill closesDialog>
          닫기
        </Button>
      </footer>
    </DialogFrame>
  );
}

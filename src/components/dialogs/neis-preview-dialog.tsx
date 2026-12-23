import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

const columns: Array<{ caption: string; className?: string }> = [
  { caption: "번호", className: "w-20" },
  { caption: "이름" },
  { caption: "학번" },
  { caption: "상태", className: "text-right" },
];

const rows: Array<{
  no: string;
  name: string;
  studentNo: string;
  status: string;
  statusTone: BadgeTone;
}> = [
  { no: "01", name: "강서진", studentNo: "2101", status: "그대로", statusTone: "pending" },
  { no: "02", name: "권도현", studentNo: "2102", status: "변경", statusTone: "info" },
  { no: "07", name: "김민준", studentNo: "2107", status: "학번 불일치", statusTone: "warning" },
  { no: "12", name: "한소희", studentNo: "2112", status: "그대로", statusTone: "pending" },
  { no: "24", name: "황지민", studentNo: "2124", status: "신규", statusTone: "success" },
];

export default function NeisPreviewDialog() {
  return (
    <DialogFrame
      labelledBy="neis-preview-title"
      describedBy="neis-preview-desc"
      className="max-w-[800px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="neis-preview-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            NEIS 학급 미리보기
          </h1>
          <p
            id="neis-preview-desc"
            className="font-body text-body-md text-on-surface-variant text-pretty tabular-nums"
          >
            2학년 1반 · 24명
          </p>
        </div>
        <DialogCloseButton
          aria-label="닫기"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full text-on-surface-variant hover:bg-surface-container-highest transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary shrink-0"
        >
          <Icon name="close" className="text-[20px]" />
        </DialogCloseButton>
      </header>
      <div className="flex flex-wrap items-center gap-gutter-sm">
        <Badge tone="info" className="tabular-nums">
          신규 2
        </Badge>
        <Badge tone="warning" className="tabular-nums">
          변경 1
        </Badge>
        <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-sm bg-surface-container-lowest text-on-surface-variant border border-outline-variant/40">
          <span className="font-label text-label-md tabular-nums">그대로 21</span>
        </span>
      </div>
      <div className="rounded-md bg-surface-container-lowest border border-outline-variant/40 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-outline-variant/40 bg-surface-container-low/60">
              {columns.map((item) => (
                <th
                  key={item.caption}
                  className={cn(
                    "px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant",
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
                <td className="px-gutter-md py-gutter-sm font-body text-body-md text-on-surface-variant tabular-nums">
                  {item.no}
                </td>
                <td className="px-gutter-md py-gutter-sm font-label text-label-lg text-on-surface">
                  {item.name}
                </td>
                <td className="px-gutter-md py-gutter-sm font-body text-body-md text-on-surface tabular-nums">
                  {item.studentNo}
                </td>
                <td className="px-gutter-md py-gutter-sm text-right">
                  <Badge tone={item.statusTone}>{item.status}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
        <Button variant="text" size="compact" pill closesDialog>
          취소
        </Button>
        <Button variant="primary" size="md" pill closesDialog className="gap-gutter-sm">
          <Icon name="sync" className="text-[18px]" />
          반영
        </Button>
      </footer>
    </DialogFrame>
  );
}

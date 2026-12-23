import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn } from "@/lib/cn";

const columns: Array<{ caption: string; className?: string }> = [
  { caption: "행", className: "whitespace-nowrap" },
  { caption: "학번", className: "whitespace-nowrap" },
  { caption: "오류 사유" },
];

const rows: Array<{ col1: string; studentNo: string; reason: string; reasonClass?: string }> = [
  { col1: "42", studentNo: "2199", reason: "존재하지 않는 학번" },
  {
    col1: "118",
    studentNo: "2205",
    reason: "1일 인정 상한(8시간) 초과",
    reasonClass: "tabular-nums",
  },
  { col1: "275", studentNo: "2314", reason: "활동일 형식 오류 (YYYY.MM.DD)" },
];

export default function VolunteerImportDialog() {
  return (
    <DialogFrame
      labelledBy="vol-excel-title"
      describedBy="vol-excel-desc"
      className="max-w-[760px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="vol-excel-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            봉사시간 Excel 일괄 업로드
          </h1>
          <p
            id="vol-excel-desc"
            className="font-body text-body-md text-on-surface-variant text-pretty"
          >
            업로드한 엑셀을 검증해 반영 가능한 행과 오류 행을 구분합니다
          </p>
        </div>
        <DialogCloseButton
          aria-label="닫기"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full text-on-surface-variant hover:bg-surface-container-highest transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary shrink-0"
        >
          <Icon name="close" className="text-[20px]" />
        </DialogCloseButton>
      </header>
      <DialogForm className="flex flex-col gap-gutter-md">
        <SegmentedControl
          label="연동 양식"
          size="lg"
          items={[{ label: "1365" }, { label: "NEIS" }]}
        />
        <div className="rounded-md bg-surface-container-low px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <div className="w-9 h-9 rounded-sm bg-success-container text-on-success-container flex items-center justify-center shrink-0">
              <Icon name="table_view" className="text-[18px]" />
            </div>
            <span className="font-title text-title-md text-on-surface tabular-nums truncate">
              1365_봉사실적_2026-11.xlsx · 412행
            </span>
          </div>
          <button
            type="button"
            className="font-label text-label-md text-primary hover:underline shrink-0 whitespace-nowrap"
          >
            파일 변경
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-xs">
          <Badge tone="pending" className="tabular-nums">
            전체 412행
          </Badge>
          <Badge tone="success" className="tabular-nums">
            반영 가능 398
          </Badge>
          <Badge tone="error" className="tabular-nums">
            오류 14
          </Badge>
        </div>
        <div className="border-t border-b border-outline-variant/40 overflow-hidden">
          <table className="w-full border-collapse text-left">
            <thead className="bg-surface-container-low/70 border-b border-outline-variant/40">
              <tr>
                {columns.map((item) => (
                  <th
                    key={item.caption}
                    scope="col"
                    className={cn(
                      "px-gutter-md py-gutter-xs font-label text-label-md text-on-surface-variant",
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
                <tr key={item.col1}>
                  <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm text-on-surface-variant tabular-nums">
                    {item.col1}
                  </td>
                  <td className="px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface tabular-nums">
                    {item.studentNo}
                  </td>
                  <td
                    className={cn(
                      "px-gutter-md py-gutter-sm font-body text-body-sm text-error",
                      item.reasonClass,
                    )}
                  >
                    {item.reason}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <label className="inline-flex items-center gap-gutter-sm cursor-pointer">
            <input
              type="checkbox"
              defaultChecked
              className="rounded border-outline-variant text-primary focus:ring-primary"
            />
            <span className="font-body text-body-md text-on-surface tabular-nums">
              오류 14행은 건너뛰고 나머지만 반영
            </span>
          </label>
          <button
            type="button"
            className="inline-flex items-center gap-gutter-xs text-primary font-label hover:underline whitespace-nowrap"
          >
            <Icon name="download" className="text-[18px]" />
            <span className="font-label text-label-md">오류 리포트 CSV 받기</span>
          </button>
        </div>
        <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="upload_file" className="text-[18px]" />
            <span className="font-label text-label-lg tabular-nums">398건 반영</span>
          </Button>
        </footer>
      </DialogForm>
    </DialogFrame>
  );
}

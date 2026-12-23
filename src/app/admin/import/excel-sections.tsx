import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

const batches = [
  { file: "학생_2026.xlsx", kind: "학생 명단", processed: "412 / 412", errors: 0 },
  { file: "교사_명단_2026.xlsx", kind: "교사 명단", processed: "41 / 41", errors: 0 },
];

const templates = [
  { name: "학생 명단 양식" },
  { name: "교사 명단 양식", fields: "이름·이메일·직책·담임 학급" },
  { name: "봉사시간 1365 양식" },
  { name: "NEIS 양식" },
];

const cellClass = "px-gutter-sm py-gutter-sm whitespace-nowrap";
const headClass = cn(cellClass, "font-label text-label-md text-on-surface-variant");
const linkClass =
  "px-gutter-sm py-1 rounded-md text-primary hover:bg-primary-soft font-label text-label-md shrink-0 whitespace-nowrap transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary";

export function ExcelSections() {
  return (
    <>
      <Card aria-label="최근 배치 작업" className="lg:col-span-2 gap-gutter-sm lg:gap-gutter-md">
        <CardHeader title="최근 배치 작업">
          <button type="button" className={cn(linkClass, "inline-flex items-center gap-gutter-xs")}>
            <Icon name="download" className="text-[16px]" />
            에러 CSV 받기
          </button>
        </CardHeader>
        <ul className="flex flex-col gap-gutter-xs lg:hidden">
          {batches.map(({ file, kind, processed, errors }) => (
            <li
              key={file}
              className="rounded-sm bg-surface-container-low p-gutter-sm flex items-center justify-between gap-gutter-sm"
            >
              <div className="flex flex-col min-w-0">
                <span className="font-label text-label-lg text-on-surface truncate">{file}</span>
                <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                  {kind} · {processed} · 오류 {errors}
                </span>
              </div>
              <Badge tone="success" size="sm">
                완료
              </Badge>
            </li>
          ))}
        </ul>
        <table className="w-full border-collapse text-left max-lg:hidden">
          <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
            <tr>
              <th scope="col" className={headClass}>
                파일
              </th>
              <th scope="col" className={headClass}>
                종류
              </th>
              {["처리", "오류", "상태"].map((column) => (
                <th key={column} scope="col" className={cn(headClass, "text-right")}>
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/30 font-body text-body-md text-on-surface-variant tabular-nums">
            {batches.map(({ file, kind, processed, errors }) => (
              <tr key={file}>
                <td className={cn(cellClass, "font-title text-title-md text-on-surface")}>
                  {file}
                </td>
                <td className={cellClass}>{kind}</td>
                <td className={cn(cellClass, "text-right text-on-surface")}>{processed}</td>
                <td className={cn(cellClass, "text-right")}>{errors}</td>
                <td className={cn(cellClass, "text-right")}>
                  <Badge tone="success">완료</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Card aria-label="양식 받기" className="justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-sm">
          <CardHeader title="양식 받기" />
          <ul className="divide-y divide-outline-variant/30">
            {templates.map(({ name, fields }) => (
              <li
                key={name}
                className="py-gutter-xs flex items-center justify-between gap-gutter-sm"
              >
                <div className="flex flex-col min-w-0">
                  <span className="font-body text-body-md text-on-surface">{name}</span>
                  {fields ? (
                    <span className="font-label text-label-md text-on-surface-variant">
                      {fields}
                    </span>
                  ) : null}
                </div>
                <button type="button" aria-label={`${name} 받기`} className={linkClass}>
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
      </Card>
    </>
  );
}

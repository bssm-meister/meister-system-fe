import { Button } from "@/components/ui/button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn } from "@/lib/cn";

const columns = [
  { caption: "영역", className: "px-gutter-md" },
  { caption: "만점", className: "px-gutter-sm text-right" },
  { caption: "S", className: "px-gutter-sm text-right" },
  { caption: "A", className: "px-gutter-sm text-right" },
  { caption: "B", className: "px-gutter-sm text-right" },
  { caption: "미달성", className: "px-gutter-md text-right" },
];

const grades = ["S", "A", "B"] as const;

const rows = [
  { area: "직업기초능력", maxScore: 90, cutoffs: { S: 80, A: 70, B: 60 } },
  { area: "전문기술역량", maxScore: 270, cutoffs: { S: 240, A: 210, B: 180 } },
  { area: "인성/직업의식", maxScore: 180, cutoffs: { S: 160, A: 140, B: 120 } },
  { area: "인문학적 소양", maxScore: 180, cutoffs: { S: 160, A: 140, B: 120 } },
  { area: "외국어 능력", maxScore: 180, cutoffs: { S: 160, A: 140, B: 120 } },
];

export default function GradeBandsDialog() {
  return (
    <DialogFrame labelledBy="cutoffs-title" describedBy="cutoffs-desc" className="max-w-[720px]">
      <DialogHeader
        titleId="cutoffs-title"
        title="학년 · 영역별 등급 급간"
        descriptionId="cutoffs-desc"
        description="학년별 인증 영역 만점과 S · A · B · 미달성 기준 점수를 설정합니다"
      />
      <DialogForm className="flex flex-col gap-gutter-md">
        <SegmentedControl
          label="학년 선택"
          defaultIndex={1}
          size="lg"
          items={[{ label: "1학년" }, { label: "2학년" }, { label: "3학년" }]}
        />
        <div className="bg-surface-container-lowest rounded-md border border-outline-variant/40 overflow-hidden">
          <table className="w-full border-collapse text-left">
            <thead className="bg-surface-container-low/70 border-b border-outline-variant/40">
              <tr>
                {columns.map((item) => (
                  <th
                    key={item.caption}
                    scope="col"
                    className={cn(
                      "py-gutter-xs font-label text-label-md text-on-surface-variant whitespace-nowrap",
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
                <tr key={item.area}>
                  <td className="px-gutter-md py-gutter-xs font-title text-title-md text-on-surface whitespace-nowrap">
                    {item.area}
                  </td>
                  <td className="px-gutter-sm py-gutter-xs text-right font-body text-body-md text-on-surface-variant tabular-nums">
                    {item.maxScore}
                  </td>
                  {grades.map((grade) => (
                    <td key={grade} className="px-gutter-sm py-gutter-xs text-right">
                      <input
                        type="number"
                        defaultValue={item.cutoffs[grade]}
                        aria-label={`${item.area} ${grade}`}
                        className="w-16 px-gutter-sm py-gutter-xs rounded-sm border border-outline-variant/50 bg-surface-container-low font-body text-body-sm text-on-surface text-right tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                      />
                    </td>
                  ))}
                  <td className="px-gutter-md py-gutter-xs text-right font-body text-body-sm text-error tabular-nums whitespace-nowrap">
                    {item.cutoffs.B} 미만
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="save" className="text-[18px]" />
            저장
          </Button>
        </DialogFooter>
      </DialogForm>
    </DialogFrame>
  );
}

import { Button } from "@/components/ui/button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

const items: Array<{
  label: string;
  htmlFor: string;
  content: React.ReactNode;
  className: string;
}> = [
  {
    label: "항목명",
    htmlFor: "cfg-name",
    content: (
      <input
        id="cfg-name"
        type="text"
        defaultValue="교내·외 대회"
        className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
      />
    ),
    className: "col-span-12 md:col-span-5",
  },
  {
    label: "배점 유형",
    htmlFor: "cfg-type",
    content: (
      <select
        id="cfg-type"
        className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-mono text-mono-sm text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
        defaultValue="LOOKUP_TABLE"
      >
        <option value="FIXED">FIXED</option>
        <option value="TIERED_DECAY">TIERED_DECAY</option>
        <option value="LOOKUP_TABLE">LOOKUP_TABLE</option>
        <option value="HOURLY_ACCUMULATED">HOURLY_ACCUMULATED</option>
        <option value="COUNT_BASED">COUNT_BASED</option>
        <option value="WEIGHTED_SUM">WEIGHTED_SUM</option>
        <option value="PERCENTILE_RANK">PERCENTILE_RANK</option>
        <option value="MANUAL_RUBRIC">MANUAL_RUBRIC</option>
      </select>
    ),
    className: "col-span-8 md:col-span-5",
  },
  {
    label: "상한",
    htmlFor: "cfg-cap",
    content: (
      <input
        id="cfg-cap"
        type="number"
        defaultValue="40"
        className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
      />
    ),
    className: "col-span-4 md:col-span-2",
  },
];

const rows = [
  { level: "대상", score: "40" },
  { level: "금상", score: "35" },
  { level: "은상", score: "30" },
  { level: "장려상", score: "20" },
];

export default function ItemEditDialog() {
  return (
    <DialogFrame
      labelledBy="rule-config-title"
      describedBy="rule-config-desc"
      className="max-w-[720px]"
    >
      <DialogHeader
        titleId="rule-config-title"
        title="세부 평가 항목 · rule_config"
        descriptionId="rule-config-desc"
        description="항목별 배점 유형과 점수 환산 규칙을 구성합니다"
      />
      <DialogForm className="flex flex-col gap-gutter-md">
        <div className="grid grid-cols-12 gap-gutter-md">
          {items.map((item) => (
            <div key={item.label} className={cn("flex flex-col gap-gutter-xs", item.className)}>
              <label htmlFor={item.htmlFor} className="font-label text-label-md text-on-surface">
                {item.label}
              </label>
              {item.content}
            </div>
          ))}
        </div>
        <div className="bg-surface-container-lowest rounded-md border border-outline-variant/40 overflow-hidden">
          <table className="w-full border-collapse text-left">
            <thead className="bg-surface-container-low/70 border-b border-outline-variant/40">
              <tr>
                <th
                  scope="col"
                  className="px-gutter-md py-gutter-xs font-label text-label-md text-on-surface-variant"
                >
                  수상 등급
                </th>
                <th
                  scope="col"
                  className="px-gutter-md py-gutter-xs font-label text-label-md text-on-surface-variant text-right"
                >
                  점수
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {rows.map((item) => (
                <tr key={item.level}>
                  <td className="px-gutter-md py-gutter-xs font-body text-body-md text-on-surface">
                    {item.level}
                  </td>
                  <td className="px-gutter-md py-gutter-xs text-right font-title text-title-md text-on-surface tabular-nums">
                    {item.score}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface-variant">
            rule_config JSON 미리보기 (읽기 전용)
          </span>
          <pre className="rounded-md bg-surface-container-lowest border border-outline-variant/40 p-gutter-md font-mono text-mono-sm text-on-surface overflow-x-auto tabular-nums">
            {
              '{"type": "LOOKUP_TABLE", "max_score": 40, "table": {"대상": 40, "금상": 35, "은상": 30, "장려상": 20}}'
            }
          </pre>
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

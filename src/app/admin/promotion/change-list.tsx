"use client";

import { useDialog } from "@/components/dialogs/dialog-provider";
import { Badge } from "@/components/ui/badge";
import { ListCard } from "@/components/ui/list-card";
import { cn } from "@/lib/cn";
import { changes, nextClassOf, verdictTone, type StudentChange } from "./changes";

const columns = ["학생 고유 키", "이름", "2026 학적", "2027 반편성", "판정"];
const cellClass = "px-gutter-md py-gutter-sm whitespace-nowrap";
const headClass = cn(cellClass, "font-label text-label-md text-on-surface-variant");

export function ChangeList() {
  const { open } = useDialog();

  function review(change: StudentChange) {
    open("promotion-detail", {
      data: {
        name: change.name,
        code: change.key,
        previousClass: change.current,
        nextClass: change.next,
        verdict: change.verdict,
      },
    });
  }

  return (
    <section aria-label="학적 변동자 검수 목록">
      <div className="flex flex-col gap-gutter-sm lg:hidden">
        {changes.map((change) => (
          <ListCard
            key={change.key}
            dense
            title={`${change.name} · ${change.key}`}
            caption={
              <span className={cn("tabular-nums", change.verdict === "매칭 누락" && "text-error")}>
                {change.current ?? "—"} → {nextClassOf(change)}
              </span>
            }
            trailing={
              <Badge tone={verdictTone[change.verdict]} size="sm">
                {change.verdict}
              </Badge>
            }
            onSelect={() => review(change)}
          />
        ))}
      </div>
      <div className="max-lg:hidden bg-surface-container-lowest rounded-lg overflow-hidden">
        <table className="w-full border-collapse text-left">
          <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
            <tr>
              {columns.map((column) => (
                <th key={column} scope="col" className={headClass}>
                  {column}
                </th>
              ))}
              <th scope="col" className={cn(headClass, "text-right")}>
                <span className="sr-only">상세 검수</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/30 font-body text-body-md text-on-surface-variant tabular-nums">
            {changes.map((change) => (
              <tr
                key={change.key}
                className="hover:bg-surface-container-low/40 transition-colors duration-state-change"
              >
                <td className={cn(cellClass, "font-mono text-label-md")}>{change.key}</td>
                <td className={cn(cellClass, "font-title text-title-md text-on-surface")}>
                  {change.name}
                </td>
                <td className={cellClass}>{change.current ?? "—"}</td>
                <td
                  className={cn(
                    cellClass,
                    change.next && "text-on-surface",
                    change.verdict === "매칭 누락" && "text-error",
                  )}
                >
                  {nextClassOf(change)}
                </td>
                <td className={cellClass}>
                  <Badge tone={verdictTone[change.verdict]}>{change.verdict}</Badge>
                </td>
                <td className={cn(cellClass, "text-right")}>
                  <button
                    type="button"
                    onClick={() => review(change)}
                    className="px-gutter-sm py-1 rounded-md text-primary hover:bg-primary-soft font-label text-label-md transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    상세 검수
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

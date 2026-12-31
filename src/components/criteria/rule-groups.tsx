import type { RuleView } from "@/lib/api/endpoints/points";
import { cn } from "@/lib/cn";
import { formatPoints, groupRulesByPoints, pointLabel, pointTextClass } from "@/lib/points";

/** 생활규정을 상점과 벌점으로 나누고 같은 점수끼리 묶은 목록 */
export function RuleGroups({ rules, className }: { rules: RuleView[]; className?: string }) {
  return (
    <div className={cn("grid items-start gap-gutter-lg", className)}>
      {(["MERIT", "DEMERIT"] as const).map((type) => {
        const groups = groupRulesByPoints(rules, type);
        if (groups.length === 0) return null;
        return (
          <section key={type} aria-label={pointLabel[type]} className="min-w-0">
            <h3 className="pb-gutter-xs border-b-2 border-outline-variant/60 flex items-baseline gap-gutter-xs font-title text-title-lg text-on-surface">
              {pointLabel[type]}
              <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                {groups.reduce((sum, group) => sum + group.rules.length, 0)}개
              </span>
            </h3>
            <ul className="divide-y divide-outline-variant/40">
              {groups.map((group) => (
                <li key={group.points} className="py-gutter-sm flex gap-gutter-sm">
                  <span
                    className={cn(
                      "w-14 shrink-0 font-title text-title-lg tabular-nums whitespace-nowrap",
                      pointTextClass[type],
                    )}
                  >
                    {formatPoints(type, group.points)}점
                  </span>
                  <ul className="min-w-0 flex-1 flex flex-col gap-gutter-sm">
                    {group.rules.map((rule) => (
                      <li key={rule.id} className="flex flex-col">
                        <span className="font-body text-body-lg text-on-surface break-keep">
                          {rule.name}
                        </span>
                        {rule.description ? (
                          <span className="font-body text-body-sm text-on-surface-variant text-pretty break-keep">
                            {rule.description}
                          </span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

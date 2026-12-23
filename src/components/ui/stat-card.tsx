import { cn } from "@/lib/cn";
import { Icon } from "./icon";

export type Stat = {
  title: string;
  /** 제목 아래에 붙는 대상 */
  scope?: string;
  icon: string;
  iconClass: string;
  value: string;
  /** 값 뒤에 작게 붙는 단위 */
  unit?: string;
  valueClass?: string;
};

/** 화면 위쪽에 나란히 두는 지표 카드 */
export function StatCard({
  title,
  scope,
  icon,
  iconClass,
  value,
  unit,
  valueClass = "text-on-surface",
}: Stat) {
  return (
    <article className="h-full bg-surface-container-lowest rounded-md lg:rounded-lg max-lg:border border-outline-variant/60 p-gutter-md flex flex-col justify-between gap-1 lg:gap-gutter-sm">
      <div className="flex items-center justify-between gap-gutter-xs">
        <div className="flex flex-col text-on-surface-variant">
          <span className="font-label text-label-md lg:font-title lg:text-title-md">{title}</span>
          {scope ? <span className="font-label text-label-md">{scope}</span> : null}
        </div>
        <div
          className={cn(
            "w-8 h-8 rounded-md flex items-center justify-center shrink-0 max-lg:hidden",
            iconClass,
          )}
        >
          <Icon name={icon} className="text-[18px]" />
        </div>
      </div>
      <div className="flex items-baseline gap-gutter-xs tabular-nums whitespace-nowrap">
        <span className={cn("font-headline text-headline-md lg:text-headline-lg", valueClass)}>
          {value}
        </span>
        {unit ? (
          <span className="font-title text-title-md text-on-surface-variant">{unit}</span>
        ) : null}
      </div>
    </article>
  );
}

type StatTileProps = {
  label: string;
  value: string;
  size?: "md" | "lg";
  className?: string;
  valueClass?: string;
};

/** 모바일 카드 안에 들어가는 작은 지표 */
export function StatTile({
  label,
  value,
  size = "md",
  className = "bg-surface-container-low",
  valueClass = "text-on-surface",
}: StatTileProps) {
  return (
    <div className={cn("rounded-sm p-gutter-sm flex flex-col", className)}>
      <span className="font-label text-label-sm text-on-surface-variant">{label}</span>
      <span
        className={cn(
          "tabular-nums",
          size === "lg" ? "font-headline text-headline-md" : "font-title text-title-md",
          valueClass,
        )}
      >
        {value}
      </span>
    </div>
  );
}

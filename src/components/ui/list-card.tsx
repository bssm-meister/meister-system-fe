import { cn } from "@/lib/cn";

type ListCardProps = {
  title: string;
  caption: React.ReactNode;
  /** 오른쪽에 두는 배지나 값 */
  trailing?: React.ReactNode;
  /** 교사·관리자 화면은 제목이 작다 */
  dense?: boolean;
  selected?: boolean;
  /** 넘기면 누를 수 있는 카드가 된다 */
  onSelect?: () => void;
};

/** 모바일에서 표의 한 행을 대신하는 카드 */
export function ListCard({
  title,
  caption,
  trailing,
  dense = false,
  selected = false,
  onSelect,
}: ListCardProps) {
  const className = cn(
    "w-full text-left rounded-md border p-gutter-md flex items-center justify-between gap-gutter-sm",
    selected
      ? "bg-primary-soft/60 border-primary/50"
      : "bg-surface-container-lowest border-outline-variant/60",
  );
  const content = (
    <>
      <span className="flex flex-col gap-0.5 min-w-0">
        <span
          className={cn(
            "text-on-surface truncate",
            dense ? "font-label text-label-lg" : "font-title text-title-md",
          )}
        >
          {title}
        </span>
        <span className="font-body text-body-sm text-on-surface-variant tabular-nums truncate">
          {caption}
        </span>
      </span>
      {trailing}
    </>
  );

  if (!onSelect) return <div className={className}>{content}</div>;
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        className,
        "transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary",
      )}
    >
      {content}
    </button>
  );
}

/** 조건에 맞는 카드가 없을 때 */
export function EmptyCard({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-md border border-outline-variant/60 bg-surface-container-lowest px-gutter-md py-gutter-xl text-center font-body text-body-md text-on-surface-variant">
      {children}
    </p>
  );
}

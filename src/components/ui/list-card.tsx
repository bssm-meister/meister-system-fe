import { cn } from "@/lib/cn";

type ListCardProps = {
  title: React.ReactNode;
  caption: React.ReactNode;
  /** 카드를 누르는 것과 따로 동작하는 왼쪽 체크박스 */
  leading?: React.ReactNode;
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
  leading,
  trailing,
  dense = false,
  selected = false,
  onSelect,
}: ListCardProps) {
  const cardClass = cn(
    "w-full rounded-md border p-gutter-md flex gap-gutter-sm",
    !selected && "bg-surface-container-lowest border-outline-variant/60",
    selected &&
      (dense
        ? "bg-surface-container-lowest border-primary ring-1 ring-inset ring-primary"
        : "bg-primary-soft/60 border-primary/50"),
  );
  const contentClass = "text-left flex items-center justify-between gap-gutter-sm";
  const buttonProps = { type: "button", "aria-pressed": selected, onClick: onSelect } as const;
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
        <span
          className={cn(
            "font-body text-body-sm text-on-surface-variant truncate",
            !dense && "tabular-nums",
          )}
        >
          {caption}
        </span>
      </span>
      {trailing}
    </>
  );

  if (!onSelect) return <div className={cn(cardClass, contentClass)}>{content}</div>;
  if (leading) {
    return (
      <div
        className={cn(
          cardClass,
          "items-center has-[button:focus-visible]:outline-2 outline-primary",
        )}
      >
        {leading}
        <button {...buttonProps} className={cn(contentClass, "flex-1 min-w-0 outline-hidden")}>
          {content}
        </button>
      </div>
    );
  }
  return (
    <button
      {...buttonProps}
      className={cn(
        cardClass,
        contentClass,
        "transition-colors duration-state-change focus-visible:outline-2 outline-primary",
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

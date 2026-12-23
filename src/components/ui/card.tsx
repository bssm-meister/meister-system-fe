import { cn } from "@/lib/cn";

/** 내용을 묶는 흰 카드. 모바일에서는 테두리를 두르고 여백을 줄인다. */
export function Card({ className, ...props }: React.ComponentProps<"section">) {
  return (
    <section
      className={cn(
        "bg-surface-container-lowest rounded-md lg:rounded-lg max-lg:border max-lg:border-outline-variant/60 p-gutter-md lg:p-gutter-lg flex flex-col",
        className,
      )}
      {...props}
    />
  );
}

type CardHeaderProps = {
  title: React.ReactNode;
  /** 모바일에서 제목 아래에 선을 긋는다 */
  divided?: boolean;
  /** 제목 오른쪽에 두는 값이나 버튼 */
  children?: React.ReactNode;
};

export function CardHeader({ title, divided = true, children }: CardHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-gutter-sm",
        divided && "max-lg:pb-gutter-xs max-lg:border-b border-outline-variant/40",
      )}
    >
      <h2 className="font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface">
        {title}
      </h2>
      {children}
    </div>
  );
}

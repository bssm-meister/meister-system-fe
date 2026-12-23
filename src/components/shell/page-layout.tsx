import { cn } from "@/lib/cn";

type PageMainProps = {
  /** 구역 사이를 좁게 둔다 */
  compact?: boolean;
  className?: string;
  children: React.ReactNode;
};

/** 화면 본문. 모바일에서는 여백을 줄인다. */
export function PageMain({ compact = false, className, children }: PageMainProps) {
  return (
    <main
      className={cn(
        "flex-1 min-w-0 px-mobile-margin py-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md",
        !compact && "lg:gap-gutter-lg",
        className,
      )}
    >
      {children}
    </main>
  );
}

export function PageTitle({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <h1
      className={cn(
        "font-headline text-display-md-mobile lg:text-headline-lg text-on-surface",
        className,
      )}
    >
      {children}
    </h1>
  );
}

/** 본문 옆에 SidePanel을 두는 화면. 모바일에서는 패널이 본문 아래로 내려간다. */
export function SplitPage({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex-1 flex min-w-0 max-lg:flex-col max-lg:*:flex-none", className)}>
      {children}
    </div>
  );
}

type SidePanelProps = {
  label: string;
  /** 데스크톱에서의 폭. lg: 접두사를 붙여 넘긴다. */
  className?: string;
  ref?: React.Ref<HTMLElement>;
  children: React.ReactNode;
};

export function SidePanel({ label, className, ref, children }: SidePanelProps) {
  return (
    <aside
      ref={ref}
      aria-label={label}
      className={cn(
        "bg-surface-container-lowest border-outline-variant/60 flex flex-col",
        "max-lg:mx-mobile-margin max-lg:mb-gutter-md max-lg:p-gutter-md max-lg:rounded-md max-lg:border max-lg:gap-gutter-md max-lg:scroll-mt-[72px]",
        "lg:shrink-0 lg:justify-between lg:gap-gutter-lg lg:p-gutter-lg lg:border-l lg:border-outline-variant/40",
        className,
      )}
    >
      {children}
    </aside>
  );
}

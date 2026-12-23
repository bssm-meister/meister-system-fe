import { cn } from "@/lib/cn";
import { BrandMark } from "./brand-mark";

/** 메뉴 없이 서비스 이름만 보이는 모바일 상단바 */
export function PlainBar({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <header
      className={cn(
        "sticky top-0 z-20 h-14 shrink-0 px-mobile-margin flex items-center justify-between gap-gutter-sm bg-surface-container-lowest border-b border-outline-variant/40",
        className,
      )}
    >
      <div className="flex items-center gap-gutter-sm min-w-0">
        <BrandMark size="sm" />
        <span className="font-title text-title-md truncate">마이스터 인증제</span>
      </div>
      {children}
    </header>
  );
}

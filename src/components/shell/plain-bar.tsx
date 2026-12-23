import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";
import { BrandMark } from "./brand-mark";

type PlainBarProps = {
  /** 하위 화면이면 서비스 이름 대신 뒤로 가기와 화면 제목을 보인다 */
  back?: { href: string; title: string };
  className?: string;
  children?: React.ReactNode;
};

/** 모바일 상단바. 오른쪽에 둘 버튼은 children으로 받는다. */
export function PlainBar({ back, className, children }: PlainBarProps) {
  return (
    <header
      className={cn(
        "sticky top-0 z-20 h-14 shrink-0 px-mobile-margin flex items-center justify-between gap-gutter-sm bg-surface-container-lowest border-b border-outline-variant/40",
        className,
      )}
    >
      {back ? (
        <div className="flex items-center gap-gutter-xs min-w-0">
          <Link
            href={back.href}
            aria-label="뒤로 가기"
            className="w-10 h-10 -ml-2 inline-flex items-center justify-center rounded-full text-on-surface hover:bg-surface-container shrink-0"
          >
            <Icon name="arrow_back" className="text-[22px]" />
          </Link>
          <span className="font-title text-title-md truncate">{back.title}</span>
        </div>
      ) : (
        <div className="flex items-center gap-gutter-sm min-w-0">
          <BrandMark size="sm" />
          <span className="font-title text-title-md truncate">마이스터 인증제</span>
        </div>
      )}
      {children}
    </header>
  );
}

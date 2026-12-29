"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button, buttonClass } from "@/components/ui/button";
import { roleHomePath, useAuth } from "@/lib/api/auth-store";
import { cn } from "@/lib/cn";
import { resolveAuthenticatedDestination } from "@/lib/login-redirect";

const documents = [
  { href: "/help", label: "도움말" },
  { href: "/terms", label: "이용약관" },
  { href: "/privacy", label: "개인정보처리방침" },
];

const accountButton = { variant: "neutral", size: "compact" } as const;

/** 로그인했으면 대시보드로 돌아가는 링크, 아니면 로그인 창을 여는 버튼 */
function AccountButton() {
  const { user, isLoading } = useAuth();
  if (user) {
    return (
      <Link
        href={roleHomePath(user.role)}
        className={buttonClass({ ...accountButton, className: "rounded-sm!" })}
      >
        대시보드로
      </Link>
    );
  }
  return (
    <Button
      {...accountButton}
      dialog="login"
      className={cn("rounded-sm!", isLoading && "invisible")}
    >
      로그인
    </Button>
  );
}

export function PublicNav() {
  const pathname = usePathname();
  const { user, isLoading } = useAuth();
  const homeDestination = !isLoading && user ? resolveAuthenticatedDestination(user) : null;

  return (
    <nav aria-label="공개 메뉴" className="flex items-center gap-gutter-lg">
      {documents.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className={cn(
            "font-label text-label-lg max-lg:hidden",
            pathname === href
              ? "text-primary border-b-2 border-primary py-1"
              : "text-on-surface-variant hover:text-on-surface transition-colors duration-state-change",
          )}
        >
          {label}
        </Link>
      ))}
      <AccountButton />
    </nav>
  );
}

export function PublicFooterNav() {
  const pathname = usePathname();
  const { user, isLoading } = useAuth();
  const homeDestination = !isLoading && user ? resolveAuthenticatedDestination(user) : null;
  const tailLink = homeDestination
    ? { href: homeDestination, label: "홈으로" }
    : { href: "/login", label: "로그인" };

  return (
    <nav aria-label="하단 메뉴" className="flex flex-wrap items-center gap-x-gutter-md">
      {[...documents, homeDestination ? tailLink : { href: "/", label: "처음 화면" }].map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            "min-h-10 inline-flex items-center font-label text-label-md",
            pathname === href ? "text-on-surface" : "text-on-surface-variant hover:text-on-surface",
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

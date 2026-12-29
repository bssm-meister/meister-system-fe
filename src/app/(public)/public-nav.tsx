"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { buttonClass } from "@/components/ui/button";
import { useAuth } from "@/lib/api";
import { cn } from "@/lib/cn";
import { resolveAuthenticatedDestination } from "@/lib/login-redirect";

const documents = [
  { href: "/terms", label: "이용약관" },
  { href: "/privacy", label: "개인정보처리방침" },
];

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
      <Link
        href={homeDestination ?? "/login"}
        className={buttonClass({ variant: "neutral", size: "compact", className: "rounded-sm!" })}
      >
        {homeDestination ? "홈으로" : "로그인"}
      </Link>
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
    <nav aria-label="하단 메뉴" className="flex items-center gap-gutter-md">
      {[...documents, tailLink].map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            "font-label text-label-md",
            pathname === href ? "text-on-surface" : "text-on-surface-variant hover:text-on-surface",
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

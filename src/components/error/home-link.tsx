"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { buttonClass } from "@/components/ui/button";
import { roles } from "@/lib/roles";

function HomeLinkView({ href }: { href: string }) {
  return (
    <Link href={href} className={buttonClass({ size: "cta", className: "px-gutter-xl" })}>
      대시보드로 돌아가기
    </Link>
  );
}

function CurrentHomeLink() {
  const pathname = usePathname();
  const role = Object.values(roles).find(
    ({ home }) => pathname === home || pathname.startsWith(`${home}/`),
  );
  return <HomeLinkView href={role?.home ?? "/"} />;
}

/** 주소에서 역할을 알 수 있으면 그 역할의 대시보드로, 아니면 처음 화면으로 보낸다. */
export function HomeLink() {
  return (
    <Suspense fallback={<HomeLinkView href="/" />}>
      <CurrentHomeLink />
    </Suspense>
  );
}

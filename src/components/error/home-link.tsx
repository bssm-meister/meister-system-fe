"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { buttonClass } from "@/components/ui/button";
import { findRole, roles, type Role } from "@/lib/roles";

function HomeLinkView({ role }: { role?: Role }) {
  return (
    <Link
      href={role ? roles[role].home : "/"}
      className={buttonClass({ size: "cta", className: "px-gutter-xl" })}
    >
      {role ? "대시보드로 돌아가기" : "처음 화면으로"}
    </Link>
  );
}

function CurrentHomeLink() {
  return <HomeLinkView role={findRole(usePathname())} />;
}

/** 주소에서 역할을 알 수 있으면 그 역할의 대시보드로, 아니면 처음 화면으로 보낸다. */
export function HomeLink() {
  return (
    <Suspense fallback={<HomeLinkView />}>
      <CurrentHomeLink />
    </Suspense>
  );
}

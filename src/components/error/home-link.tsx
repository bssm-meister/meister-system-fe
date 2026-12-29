"use client";

import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { roleHomePath, useAuth } from "@/lib/api/auth-store";

/** 로그인했으면 자기 대시보드로, 아니면 처음 화면으로 보낸다. */
export function HomeLink() {
  const { user } = useAuth();
  return (
    <Link
      href={user ? roleHomePath(user.role) : "/"}
      className={buttonClass({ size: "cta", className: "px-gutter-xl" })}
    >
      {user ? "대시보드로 돌아가기" : "처음 화면으로"}
    </Link>
  );
}

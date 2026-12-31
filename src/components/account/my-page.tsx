"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { NotificationList } from "@/components/account/notification-list";
import { ThemeSwitch } from "@/components/account/theme-switch";
import type { DialogId } from "@/components/dialogs/registry";
import { PageMain, PageTitle } from "@/components/shell/page-layout";
import { userInitials } from "@/components/shell/shell-user";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { useAuth, type UserProfile } from "@/lib/api";
import { cn } from "@/lib/cn";
import { type Role } from "@/lib/roles";

const card =
  "bg-surface-container-lowest rounded-md lg:rounded-lg p-gutter-md lg:p-gutter-lg flex flex-col max-lg:border max-lg:border-outline-variant/60";

const roleLabelMap: Record<Role, string> = {
  student: "학생",
  teacher: "교사",
  admin: "관리자",
};

function buildChips(role: Role, user: UserProfile): string[] {
  const chips = [roleLabelMap[role]];
  if (role === "student") {
    if (user.grade && user.class_no && user.number) {
      chips.push(`${user.grade}학년 ${user.class_no}반 ${user.number}번`);
    } else if (user.grade && user.class_no) {
      chips.push(`${user.grade}학년 ${user.class_no}반`);
    }
  } else if (role === "teacher" && user.position) {
    chips.push(user.position);
  }
  return chips;
}

function buildAffiliation(role: Role, user: UserProfile): { label: string; value: string } | null {
  if (role === "student") {
    return null;
  }
  if (role === "teacher") {
    if (user.grade && user.class_no) {
      return { label: "담당 학급", value: `${user.grade}학년 ${user.class_no}반` };
    }
    return { label: "담당 학급", value: "지정 없음" };
  }
  return null;
}

export function MyPage({ role }: { role: Role }) {
  const { user, logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);
  const [noticesLoaded, setNoticesLoaded] = useState(false);

  const handleLoaded = useCallback(() => {
    setNoticesLoaded(true);
  }, []);

  // 목록이 늦게 채워져 브라우저의 #notifications 이동이 어긋나므로 다 불러온 뒤 맞춘다.
  useEffect(() => {
    if (!noticesLoaded || window.location.hash !== "#notifications") return;
    document.getElementById("notifications")?.scrollIntoView({ block: "start" });
  }, [noticesLoaded]);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
    }
  }

  if (!user) return null;
  const chips = buildChips(role, user);
  const affiliation = buildAffiliation(role, user);

  return (
    <PageMain>
      <PageTitle>마이페이지</PageTitle>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md lg:gap-gutter-lg items-start">
        <section
          aria-label="내 계정 정보"
          className={cn(card, "lg:col-span-7 gap-gutter-md lg:gap-gutter-lg")}
        >
          <header className="flex items-center gap-gutter-md pb-gutter-md lg:pb-gutter-lg border-b border-outline-variant/40">
            <div
              aria-hidden="true"
              className="w-14 h-14 lg:w-16 lg:h-16 rounded-full bg-primary text-on-primary flex items-center justify-center font-headline text-headline-md shrink-0"
            >
              {userInitials(user)}
            </div>
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <h2 className="font-headline text-title-lg lg:text-headline-md text-on-surface">
                {user.name}
              </h2>
              <div className="flex flex-wrap items-center gap-gutter-xs tabular-nums">
                {chips.map((chip, index) => (
                  <Badge key={chip} tone={index === 0 ? "serenity" : "plain"}>
                    {chip}
                  </Badge>
                ))}
              </div>
            </div>
          </header>
          <div className="divide-y divide-outline-variant/40 *:first:pt-0 *:last:pb-0">
            <Row label="아이디" value={user.id} />
            <Row
              label="이메일"
              value={user.email || "등록된 이메일 없음"}
              action={{ label: "이메일 변경", dialog: "email-change" }}
            />
            <Row
              label="비밀번호"
              value="변경하면 모든 기기에서 로그아웃됩니다"
              action={{ label: "비밀번호 변경", dialog: "password-change" }}
            />
            {affiliation ? <Row {...affiliation} /> : null}
            <Row label="화면 테마" value="시스템 설정은 기기의 화면 모드를 따릅니다" control={<ThemeSwitch />} />
            <Row
              label="문의"
              value="오류나 불편한 점을 관리자에게 알립니다"
              action={{ label: "문의하기", dialog: "bug-report" }}
            />
          </div>
          {/* 데스크톱은 사이드바에 로그아웃이 있다 */}
          <div className="pt-gutter-sm border-t border-outline-variant/40 flex justify-end lg:hidden">
            <Button
              type="button"
              variant="dangerText"
              size="compact"
              onClick={handleLogout}
              disabled={loggingOut}
              className="gap-gutter-xs"
            >
              <Icon name="logout" className="text-[18px]" />
              {loggingOut ? "로그아웃 중..." : "로그아웃"}
            </Button>
          </div>
        </section>
        <section
          id="notifications"
          aria-labelledby="notices-title"
          className={cn(card, "scroll-mt-[72px] lg:col-span-5")}
        >
          <NotificationList role={role} onLoaded={handleLoaded} />
        </section>
      </div>
      <nav aria-label="약관" className="flex items-center gap-gutter-md">
        {[
          { href: "/terms", label: "이용약관" },
          { href: "/privacy", label: "개인정보처리방침" },
        ].map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            className="inline-flex items-center min-h-10 font-label text-label-md text-on-surface-variant hover:text-on-surface rounded-xs focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
          >
            {label}
          </Link>
        ))}
      </nav>
    </PageMain>
  );
}

function Row({
  label,
  value,
  action,
  control,
}: {
  label: string;
  value: string;
  action?: { label: string; dialog: DialogId };
  control?: React.ReactNode;
}) {
  return (
    <div className="py-gutter-sm lg:py-gutter-md flex items-center justify-between gap-gutter-sm">
      <dl
        className={cn(
          "min-w-0 flex-1 flex lg:flex-row lg:items-center lg:justify-start lg:gap-gutter-md",
          action || control ? "flex-col" : "items-center justify-between gap-gutter-sm",
        )}
      >
        <dt className="font-label text-label-md text-on-surface-variant lg:w-28 shrink-0">
          {label}
        </dt>
        <dd className="font-body text-body-md text-on-surface tabular-nums break-words min-w-0">{value}</dd>
      </dl>
      {action ? (
        <Button
          variant="text"
          size="sm"
          dialog={action.dialog}
          className="shrink-0 max-lg:rounded-full lg:px-gutter-md"
        >
          {action.label}
        </Button>
      ) : null}
      {control}
    </div>
  );
}

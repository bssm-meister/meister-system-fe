import Link from "next/link";
import { Suspense } from "react";
import { DialogButton } from "@/components/dialogs/dialog-button";
import { DialogProvider } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";
import { roles, type Role } from "@/lib/roles";
import { BottomNav, BottomNavView } from "./bottom-nav";
import { MobileBar } from "./mobile-bar";
import { PastYearNotice } from "./past-year-notice";
import { PlainBar } from "./plain-bar";
import { Sidebar, SidebarView } from "./sidebar";
import { TopBar } from "./top-bar";
import { UnreadCountProvider } from "./unread-count";

const footerItemClass =
  "min-h-11 inline-flex items-center gap-gutter-xs font-label text-label-lg text-on-surface-variant hover:text-on-surface rounded-xs focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary";

/** 데스크톱은 사이드바와 상단바, 그보다 좁으면 모바일 상단바와 하단 탭으로 감싼다. */
export function AppShell({ role, children }: { role: Role; children: React.ReactNode }) {
  return (
    <UnreadCountProvider>
      <DialogProvider>
        <div className="min-h-dvh flex bg-surface lg:bg-surface-container-low">
          <Suspense fallback={<SidebarView role={role} />}>
            <Sidebar role={role} />
          </Suspense>
          <div className="flex-1 min-w-0 flex flex-col max-lg:pb-24">
            <Suspense fallback={<PlainBar className="lg:hidden" />}>
              <MobileBar role={role} />
            </Suspense>
            <TopBar role={role} />
            <PastYearNotice role={role} />
            {children}
            {/* 데스크톱은 사이드바 아래에 같은 메뉴가 있다. */}
            <footer className="px-mobile-margin pt-gutter-sm flex gap-gutter-md lg:hidden">
              <DialogButton dialog="bug-report" className={footerItemClass}>
                <Icon name="chat" className="text-[18px]" />
                문의하기
              </DialogButton>
              <Link href={`${roles[role].home}/help`} className={footerItemClass}>
                <Icon name="help" className="text-[18px]" />
                도움말
              </Link>
            </footer>
          </div>
          <Suspense fallback={<BottomNavView role={role} />}>
            <BottomNav role={role} />
          </Suspense>
        </div>
      </DialogProvider>
    </UnreadCountProvider>
  );
}

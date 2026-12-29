import { Suspense } from "react";
import { DialogProvider } from "@/components/dialogs/dialog-provider";
import type { Role } from "@/lib/roles";
import { BottomNav, BottomNavView } from "./bottom-nav";
import { MobileBar } from "./mobile-bar";
import { PlainBar } from "./plain-bar";
import { Sidebar, SidebarView } from "./sidebar";
import { TopBar } from "./top-bar";
import { UnreadCountProvider } from "./unread-count";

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
            {children}
          </div>
          <Suspense fallback={<BottomNavView role={role} />}>
            <BottomNav role={role} />
          </Suspense>
        </div>
      </DialogProvider>
    </UnreadCountProvider>
  );
}

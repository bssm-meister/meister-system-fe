import { Suspense } from "react";
import { DialogProvider } from "@/components/dialogs/dialog-provider";
import type { Role } from "@/lib/roles";
import { Sidebar, SidebarView } from "./sidebar";
import { TopBar } from "./top-bar";

export function AppShell({ role, children }: { role: Role; children: React.ReactNode }) {
  return (
    <DialogProvider>
      <div className="min-h-screen flex bg-surface-container-low">
        <Suspense fallback={<SidebarView role={role} />}>
          <Sidebar role={role} />
        </Suspense>
        <div className="flex-1 min-w-0 flex flex-col">
          <TopBar role={role} />
          {children}
        </div>
      </div>
    </DialogProvider>
  );
}

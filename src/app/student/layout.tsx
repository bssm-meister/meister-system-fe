import { Suspense } from "react";
import { RoleGuard } from "@/components/auth/role-guard";
import { AppShell } from "@/components/shell/app-shell";

export default function StudentLayout({ children }: LayoutProps<"/student">) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-surface" />}>
      <RoleGuard allowed={["student"]}>
        <AppShell role="student">{children}</AppShell>
      </RoleGuard>
    </Suspense>
  );
}

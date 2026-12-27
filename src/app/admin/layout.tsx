import { Suspense } from "react";
import { RoleGuard } from "@/components/auth/role-guard";
import { AppShell } from "@/components/shell/app-shell";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-surface" />}>
      <RoleGuard allowed={["admin"]}>
        <AppShell role="admin">{children}</AppShell>
      </RoleGuard>
    </Suspense>
  );
}

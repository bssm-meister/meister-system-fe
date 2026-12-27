import { Suspense } from "react";
import { RoleGuard } from "@/components/auth/role-guard";
import { AppShell } from "@/components/shell/app-shell";

export default function TeacherLayout({ children }: LayoutProps<"/teacher">) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-surface" />}>
      <RoleGuard allowed={["teacher"]}>
        <AppShell role="teacher">{children}</AppShell>
      </RoleGuard>
    </Suspense>
  );
}

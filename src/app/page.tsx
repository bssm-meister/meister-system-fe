"use client";

import { Suspense, useEffect } from "react";
import { useRouter } from "next/navigation";
import { roleHomePath, useAuth } from "@/lib/api/auth-store";

function HomeRedirect() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated || !user) {
      router.replace("/login");
      return;
    }
    if (user.must_change_password) {
      router.replace("/change-password");
      return;
    }
    router.replace(roleHomePath(user.role));
  }, [isLoading, isAuthenticated, user, router]);

  return (
    <div
      role="status"
      aria-busy="true"
      className="min-h-dvh flex items-center justify-center bg-surface text-on-surface-variant font-body text-body-md"
    >
      이동하는 중입니다…
    </div>
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh flex items-center justify-center bg-surface text-on-surface-variant font-body text-body-md">
          이동하는 중입니다…
        </div>
      }
    >
      <HomeRedirect />
    </Suspense>
  );
}

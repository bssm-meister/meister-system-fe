import type { Metadata } from "next";
import { Suspense } from "react";
import { DialogProvider } from "@/components/dialogs/dialog-provider";
import { ForbiddenClient } from "./forbidden-client";

export const metadata: Metadata = { title: "접근 권한 없음" };

export default function ForbiddenPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-surface" />}>
      <DialogProvider>
        <ForbiddenClient />
      </DialogProvider>
    </Suspense>
  );
}

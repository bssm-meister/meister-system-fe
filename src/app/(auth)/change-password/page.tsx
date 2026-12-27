import type { Metadata } from "next";
import { Suspense } from "react";
import { ChangePasswordClient } from "./change-password-client";

export const metadata: Metadata = { title: "비밀번호 변경" };

export default function ChangePasswordPage() {
  return (
    <Suspense fallback={null}>
      <ChangePasswordClient />
    </Suspense>
  );
}

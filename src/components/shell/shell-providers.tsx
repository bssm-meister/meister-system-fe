"use client";

import { AcademicYearProvider } from "@/lib/api/academic-year-context";
import { AuthProvider } from "@/lib/api/auth-store";

export function ShellProviders({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <AcademicYearProvider>{children}</AcademicYearProvider>
    </AuthProvider>
  );
}

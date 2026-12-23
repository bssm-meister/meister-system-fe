import { AppShell } from "@/components/shell/app-shell";

export default function TeacherLayout({ children }: LayoutProps<"/teacher">) {
  return <AppShell role="teacher">{children}</AppShell>;
}

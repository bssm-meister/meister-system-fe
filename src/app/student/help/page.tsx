import type { Metadata } from "next";
import { HelpPage } from "@/components/help/help-page";

export const metadata: Metadata = { title: "도움말" };

export default function StudentHelpPage() {
  return <HelpPage role="student" />;
}

import type { Metadata } from "next";
import { HelpPage } from "@/components/help/help-page";

export const metadata: Metadata = { title: "도움말" };

export default function PublicHelpPage() {
  return (
    <div className="flex-1 w-full max-w-[1040px] mx-auto lg:px-page-margin flex flex-col">
      <HelpPage />
    </div>
  );
}

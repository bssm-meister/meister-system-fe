import { readFileSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { PrivacyViewer } from "./privacy-viewer";

export const metadata: Metadata = { title: "개인정보처리방침" };

export default function PrivacyPage() {
  const markdown = readFileSync(path.join(process.cwd(), "public/legal/privacy.md"), "utf8");
  return <PrivacyViewer markdown={markdown} />;
}

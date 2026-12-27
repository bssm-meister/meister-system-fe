import type { Metadata } from "next";
import { PrivacyViewer } from "./privacy-viewer";

export const metadata: Metadata = { title: "개인정보처리방침" };

export default function PrivacyPage() {
  return <PrivacyViewer />;
}

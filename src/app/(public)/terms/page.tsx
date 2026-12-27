import type { Metadata } from "next";
import { TermsViewer } from "./terms-viewer";

export const metadata: Metadata = { title: "이용약관" };

export default function TermsPage() {
  return <TermsViewer />;
}

import Link from "next/link";
import { DialogProvider } from "@/components/dialogs/dialog-provider";
import { LogoMark } from "@/components/shell/logo-mark";
import { Wordmark } from "@/components/shell/wordmark";
import { PublicFooterNav, PublicNav } from "./public-nav";

/** 로그인하지 않아도 볼 수 있는 문서 */
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <DialogProvider>
      <div className="min-h-screen flex flex-col bg-surface">
        <header className="sticky top-0 z-20 h-14 lg:h-16 bg-surface-container-lowest border-b border-outline-variant/50">
          <div className="max-w-[1040px] mx-auto h-full px-mobile-margin lg:px-page-margin flex items-center justify-between gap-gutter-md">
            <Link href="/" className="flex items-center gap-gutter-sm">
              <LogoMark className="w-8 h-8" />
              <Wordmark className="text-[1.5rem] text-on-surface" />
            </Link>
            <PublicNav />
          </div>
        </header>
        {children}
        <footer className="border-t border-outline-variant/50 bg-surface-container-low">
          <div className="max-w-[1040px] mx-auto px-mobile-margin lg:px-page-margin py-gutter-lg flex flex-wrap items-center justify-between gap-x-gutter-md gap-y-gutter-sm">
            <span className="font-body text-body-sm text-on-surface-variant">
              © 부산소프트웨어마이스터고등학교
            </span>
            <PublicFooterNav />
          </div>
        </footer>
      </div>
    </DialogProvider>
  );
}

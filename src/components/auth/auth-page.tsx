import Link from "next/link";
import { LogoMark } from "@/components/shell/logo-mark";
import { PlainBar } from "@/components/shell/plain-bar";
import { Wordmark } from "@/components/shell/wordmark";
import { cn } from "@/lib/cn";
import { Stepper } from "./stepper";

type AuthPageProps = {
  title: string;
  description?: string;
  /** 모바일에서는 description을 이 문구로 바꿔 보여 준다. 비우면 숨긴다. */
  mobileDescription?: string;
  /** 모바일 상단 모양 */
  mobileHeader: "hero" | "heroCompact" | "bar";
  /** 로그인한 상태에서 쓰는 화면이면 사용자 표시 */
  user?: { name: string; initials: string };
  logoHref?: string;
  steps?: { label: string; items: string[]; current: number };
  children: React.ReactNode;
};

/** 로그인 전후의 단독 화면. 데스크톱은 가운데 카드, 모바일은 상단 영역 아래 한 단으로 보인다. */
export function AuthPage({
  title,
  description,
  mobileDescription,
  mobileHeader,
  user,
  logoHref,
  steps,
  children,
}: AuthPageProps) {
  const brandHref = logoHref ?? (user ? "/change-password" : "/");
  return (
    <div className="min-h-screen flex flex-col bg-surface md:bg-surface-container-low">
      {mobileHeader === "bar" ? (
        <PlainBar className="md:hidden">
          {user ? <UserAvatar user={user} className="w-8 h-8" /> : null}
        </PlainBar>
      ) : (
        <MobileHero compact={mobileHeader === "heroCompact"} />
      )}
      {user ? (
        <header className="h-16 bg-surface-container-lowest border-b border-outline-variant/40 px-page-margin flex items-center justify-end shrink-0 max-md:hidden">
          <UserAvatar user={user} className="w-9 h-9" />
        </header>
      ) : null}
      <div className="flex-1 flex flex-col justify-between md:px-page-margin md:py-gutter-xl">
        <div aria-hidden="true" className="max-md:hidden" />
        <main className="w-full flex flex-col max-md:flex-1 max-md:px-mobile-margin max-md:pt-gutter-lg max-md:pb-gutter-xl md:max-w-[480px] md:mx-auto">
          <section
            aria-labelledby="auth-title"
            className="flex flex-col gap-gutter-md max-md:flex-1 md:gap-gutter-lg md:bg-surface-container-lowest md:rounded-lg md:p-gutter-xl"
          >
            <header className="flex flex-col gap-gutter-sm">
              <Link
                href={brandHref}
                className="self-start flex items-center gap-gutter-sm rounded-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4 max-md:hidden"
              >
                <LogoMark className="w-9 h-9" />
                <Wordmark className="text-[1.375rem]" />
              </Link>
              <div className="flex flex-col gap-gutter-xs">
                <h1
                  id="auth-title"
                  className="font-display text-display-md-mobile md:text-display-md text-on-surface text-balance"
                >
                  {title}
                </h1>
                {description ? (
                  <p className="font-body text-body-md text-on-surface-variant text-pretty max-md:hidden">
                    {description}
                  </p>
                ) : null}
                {mobileDescription ? (
                  <p className="font-body text-body-md text-on-surface-variant text-pretty md:hidden">
                    {mobileDescription}
                  </p>
                ) : null}
              </div>
            </header>
            {steps ? <Stepper {...steps} /> : null}
            {children}
          </section>
        </main>
        <footer className="max-md:px-mobile-margin max-md:pb-gutter-md md:pt-gutter-lg flex items-center justify-between gap-gutter-md font-label text-label-md text-on-surface-variant">
          <span>부산소프트웨어마이스터고등학교</span>
          <Link
            href="/help"
            className="min-h-10 inline-flex items-center hover:text-on-surface rounded-xs focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
          >
            도움말
          </Link>
        </footer>
      </div>
    </div>
  );
}

function MobileHero({ compact }: { compact: boolean }) {
  return (
    <header
      className={cn(
        "relative w-full bg-primary text-on-primary rounded-b-[48px] overflow-hidden flex flex-col justify-end px-mobile-margin shrink-0 md:hidden",
        compact ? "h-[200px] pb-gutter-lg" : "h-[300px] pb-gutter-xl",
      )}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 220 220"
        className="pointer-events-none absolute -top-12 -right-10 w-52 h-52 text-on-primary/10 fill-current"
      >
        <path d="M168.4,39.5C196.6,61.2,212.8,98,205,130.3C197.1,162.6,165.3,190.4,130.4,199.1C95.6,207.8,57.8,197.4,33.7,172.6C9.6,147.8,-0.7,108.6,10.1,75.4C20.9,42.2,52.7,15.1,88.2,7.7C123.7,0.3,140.3,17.8,168.4,39.5Z" />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 180 180"
        className="pointer-events-none absolute -bottom-14 -left-10 w-44 h-44 text-on-primary/10 fill-current"
      >
        <path d="M137.7,32.3C160.8,50.1,174,80.2,167.6,106.6C161.2,133,135.2,155.8,106.7,162.9C78.2,170,47.3,161.5,27.6,141.2C7.9,120.9,-0.6,88.8,8.3,61.7C17.1,34.5,43.1,12.4,72.2,6.3C101.2,0.2,114.7,14.5,137.7,32.3Z" />
      </svg>
      <div className="relative flex flex-col gap-gutter-xs">
        <p className="font-label text-label-lg">부산소프트웨어마이스터고</p>
        <Link
          href="/"
          className="self-start rounded-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-on-primary focus-visible:ring-offset-4 focus-visible:ring-offset-primary"
        >
          <Wordmark className="text-[3rem]" />
        </Link>
      </div>
    </header>
  );
}

function UserAvatar({
  user,
  className,
}: {
  user: NonNullable<AuthPageProps["user"]>;
  className: string;
}) {
  return (
    <div
      role="img"
      aria-label={`${user.name} 계정으로 로그인됨`}
      className={cn(
        "rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-label-md shrink-0",
        className,
      )}
    >
      {user.initials}
    </div>
  );
}

"use client";

import Link from "next/link";
import { Suspense, useRef, useSyncExternalStore } from "react";
import { LogoMark } from "@/components/shell/logo-mark";
import { Wordmark } from "@/components/shell/wordmark";
import { buttonClass } from "@/components/ui/button";
import { useAuth } from "@/lib/api/auth-store";
import { cn } from "@/lib/cn";
import { loginPath } from "@/lib/login-redirect";
import { HomeLogin } from "./home-login";
import { LogoParticles } from "./logo-particles";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function useReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );
}

const areas = ["직업기초능력", "전문기술역량", "인성·직업의식", "인문학적 소양", "외국어 능력"];

const steps = [
  { title: "증빙 제출", body: "학생이 활동을 증명하는 파일이나 링크를 올립니다." },
  {
    title: "교사 심사",
    body: "교사가 증빙을 확인해 점수를 주거나 보완을 요청합니다. 학생은 결과에 이의를 신청할 수 있습니다.",
  },
  { title: "위원회 심의", body: "교사 확인을 마친 실적을 인증위원회가 심의해 확정합니다." },
];

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-4 outline-primary";
const pagePadding = "px-5 md:px-[6%]";
const sectionClass = cn(
  pagePadding,
  "grid gap-x-16 gap-y-6 lg:grid-cols-[4fr_7fr] py-12 md:py-16 border-t border-outline-variant/40",
);
const sectionTitleClass = "font-headline text-headline-lg text-on-surface";

/** 서버에 다녀오지 않고 주소만 바꿔 로그인 창을 연다. */
function openLogin(event: { preventDefault: () => void }) {
  event.preventDefault();
  window.history.pushState({ loginOpenedHere: true }, "", loginPath());
}

/** 이 화면에서 연 창이면 뒤로 가서 닫고, 로그인 주소로 바로 들어왔으면 주소만 되돌린다. */
function closeLogin() {
  if (window.history.state?.loginOpenedHere) window.history.back();
  else window.history.replaceState(null, "", "/");
}

/** 로그인 전에 보이는 메인 화면. 로그인 창도 이 위에 띄운다. */
export function Landing() {
  const { user, isLoading } = useAuth();
  const stageRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const slotRef = useRef<HTMLSpanElement>(null);
  const logoRef = useRef<SVGSVGElement>(null);
  const nameRef = useRef<HTMLSpanElement>(null);
  const reducedMotion = useReducedMotion();

  // 로그인 여부를 알기 전에는 배경만 보여, 대시보드로 가는 사용자에게 메인 화면이 번쩍이지 않게 한다.
  const ready = !isLoading && !user;

  return (
    <div className="min-h-svh bg-surface-container-low text-on-surface">
      {ready ? null : (
        <p role="status" className="sr-only">
          불러오는 중입니다…
        </p>
      )}
      <Suspense fallback={null}>
        <HomeLogin onClose={closeLogin} />
      </Suspense>
      <div
        className={cn(
          "transition-opacity duration-700",
          ready ? "opacity-100" : "invisible opacity-0",
        )}
      >
        <header
          ref={headerRef}
          className={cn(
            pagePadding,
            "fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-gutter-md h-18 border-b border-transparent transition-colors duration-surface-enter data-docked:bg-surface-container-low data-docked:border-outline-variant/40",
          )}
        >
          <Link
            href="/"
            onClick={(event) => {
              event.preventDefault();
              window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
            }}
            className={cn("flex items-center gap-2.5 min-h-11 rounded-xs", focusRing)}
          >
            <span ref={slotRef} className="w-8 h-8 shrink-0" />
            <span ref={nameRef}>
              <Wordmark className="text-[1.5rem]" />
            </span>
          </Link>
          <nav aria-label="메인 메뉴" className="flex items-center gap-gutter-md md:gap-gutter-xl">
            <a
              href="#guide"
              onClick={(event) => {
                if (reducedMotion) return;
                event.preventDefault();
                document.getElementById("guide")?.scrollIntoView({ behavior: "smooth" });
              }}
              className={cn(
                "inline-flex items-center min-h-11 font-label text-label-lg whitespace-nowrap hover:text-primary transition-colors duration-state-change rounded-xs",
                focusRing,
              )}
            >
              인증제 소개
            </a>
            <Link
              href={loginPath()}
              onNavigate={openLogin}
              aria-haspopup="dialog"
              className={buttonClass({ variant: "secondary", size: "cta" })}
            >
              로그인
            </Link>
          </nav>
          <LogoMark
            ref={logoRef}
            className="pointer-events-none fixed left-0 top-0 opacity-0"
          />
        </header>

        <main>
          <section className="relative isolate flex flex-col h-svh min-h-[600px] pt-18 overflow-hidden">
            {ready ? (
              <LogoParticles
                stageRef={stageRef}
                headerRef={headerRef}
                slotRef={slotRef}
                logoRef={logoRef}
                nameRef={nameRef}
                reducedMotion={reducedMotion}
              />
            ) : null}
            <div ref={stageRef} className="flex-1 min-h-0" />
            <div className="shrink-0 flex flex-col items-center px-5 pt-gutter-lg pb-12 md:pb-16 text-center">
              <h1 className="font-display text-display-md-mobile md:text-display-md">
                마이스터 역량인증제
              </h1>
              <p className="mt-3 font-body text-[1.0625rem] leading-relaxed text-on-surface-variant text-balance break-keep">
                자격증, 대회, 프로젝트 같은 활동의 증빙을 내면 심사를 거쳐 영역별 점수로 인정받습니다.
              </p>
              <div className="mt-7 flex items-center gap-gutter-sm">
                <Link
                  href={loginPath()}
                  onNavigate={openLogin}
                  aria-haspopup="dialog"
                  className={buttonClass({ size: "lg" })}
                >
                  로그인
                </Link>
                <Link
                  href="/signup"
                  className={buttonClass({ variant: "secondary", size: "lg" })}
                >
                  회원가입
                </Link>
              </div>
            </div>
          </section>

          <section id="guide" aria-labelledby="guide-title" className={cn(sectionClass, "scroll-mt-18")}>
            <h2 id="guide-title" className={sectionTitleClass}>
              인증 영역
            </h2>
            <div>
              <ul className="flex flex-wrap gap-x-gutter-xl gap-y-gutter-sm font-title text-title-lg">
                {areas.map((area) => (
                  <li key={area}>{area}</li>
                ))}
              </ul>
              <p className="mt-gutter-md max-w-[38em] font-body text-[1rem] leading-relaxed text-on-surface-variant text-pretty break-keep">
                배점과 등급 기준은 학년도마다 정합니다. 로그인하면 영역별 점수와 등급을 볼 수 있습니다.
              </p>
            </div>
          </section>

          <section aria-labelledby="steps-title" className={sectionClass}>
            <h2 id="steps-title" className={sectionTitleClass}>
              인정 절차
            </h2>
            <ol className="flex flex-col gap-gutter-lg">
              {steps.map(({ title, body }, index) => (
                <li key={title} className="grid sm:grid-cols-[9rem_1fr] gap-x-gutter-lg gap-y-1">
                  <h3 className="font-title text-title-lg tabular-nums">
                    {index + 1}. {title}
                  </h3>
                  <p className="max-w-[34em] font-body text-[1rem] leading-relaxed text-on-surface-variant text-pretty break-keep">
                    {body}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </main>

        <footer className={cn(
            pagePadding,
            "flex flex-wrap items-center justify-between gap-x-gutter-lg gap-y-gutter-xs py-gutter-lg border-t border-outline-variant/40 font-body text-body-sm text-on-surface-variant",
          )}>
          <span>부산소프트웨어마이스터고등학교</span>
          <span className="flex flex-wrap gap-x-gutter-md">
            <Link href="/help" className={cn("py-1 hover:text-on-surface rounded-xs", focusRing)}>
              도움말
            </Link>
            <Link href="/terms" className={cn("py-1 hover:text-on-surface rounded-xs", focusRing)}>
              이용약관
            </Link>
            <Link href="/privacy" className={cn("py-1 hover:text-on-surface rounded-xs", focusRing)}>
              개인정보처리방침
            </Link>
          </span>
        </footer>
      </div>
    </div>
  );
}

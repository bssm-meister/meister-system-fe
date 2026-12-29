"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { LogoMark } from "@/components/shell/logo-mark";
import { Wordmark } from "@/components/shell/wordmark";
import { commonAnswers } from "@/components/help/common-answers";
import { buttonClass } from "@/components/ui/button";
import { useAuth } from "@/lib/api/auth-store";
import { cn } from "@/lib/cn";
import { resolveAuthenticatedDestination } from "@/lib/login-redirect";
import { HomeLogin } from "./home-login";
import { LogoParticles } from "./logo-particles";
import { MainNav } from "./main-nav";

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

const faqs = [
  {
    term: "어떤 활동을 낼 수 있나요?",
    text: "학년도마다 영역별로 정한 항목에 맞는 활동이면 됩니다. 로그인해서 ‘증빙 제출’을 누르면 낼 수 있는 항목을 영역별로 볼 수 있습니다.",
  },
  commonAnswers.files,
  commonAnswers.appeal,
  commonAnswers.signUp,
  commonAnswers.forgotPassword,
];

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-4 outline-primary";
const pagePadding = "px-5 md:px-[6%]";
const sectionClass = cn(
  pagePadding,
  "scroll-mt-18 outline-hidden grid gap-x-16 gap-y-6 lg:grid-cols-[4fr_7fr] py-12 md:py-16 border-t border-outline-variant/40",
);
const sectionTitleClass = "font-headline text-headline-lg text-on-surface";

/** 로그인 전에 보이는 메인 화면. 로그인 창도 이 위에 띄운다. */
export function Landing() {
  const { user, isLoading, connectionFailed, retryConnection } = useAuth();
  const router = useRouter();
  const stageRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const slotRef = useRef<HTMLSpanElement>(null);
  const logoRef = useRef<SVGSVGElement>(null);
  const nameRef = useRef<HTMLSpanElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (isLoading || !user) return;
    router.replace(resolveAuthenticatedDestination(user));
  }, [isLoading, user, router]);

  // 로그인 여부를 알기 전이나 연결 복구 중에는 비로그인 랜딩을 노출하지 않는다.
  const ready = !isLoading && !user && !connectionFailed;

  if (connectionFailed && !user && !isLoading) {
    return (
      <div className="min-h-svh bg-surface-container-low text-on-surface flex items-center justify-center px-5">
        <main className="max-w-[440px] w-full rounded-lg bg-surface-container-lowest p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
          <h1 className="font-headline text-headline-md text-on-surface">
            로그인 상태를 확인하지 못했습니다
          </h1>
          <p className="font-body text-body-md text-on-surface-variant text-pretty">
            서버와 연결이 원활하지 않습니다. 다시 시도하거나 로그인 화면으로 이동해 주세요.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
            <button
              type="button"
              onClick={retryConnection}
              className={buttonClass({ variant: "primary", size: "cta" })}
            >
              다시 시도
            </button>
            <Link href="/login" className={buttonClass({ variant: "secondary", size: "cta" })}>
              로그인 화면으로
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="isolate min-h-svh bg-surface-container-low text-on-surface">
      {ready ? null : (
        <div
          role="status"
          className="fixed inset-0 z-30 flex items-center justify-center px-5 pointer-events-none"
        >
          <p className="font-body text-body-md text-on-surface-variant">
            {user ? "홈 화면으로 이동하는 중입니다…" : "로그인 상태를 확인하는 중입니다…"}
          </p>
        </div>
      )}
      <Suspense fallback={null}>
        <HomeLogin />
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
            "fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-gutter-md h-18 border-b border-transparent transition-colors duration-surface-enter data-docked:bg-surface-container-low data-docked:border-outline-variant/40 has-aria-expanded:bg-surface-container-low",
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
          <MainNav reducedMotion={reducedMotion} />
          <LogoMark
            ref={logoRef}
            className="pointer-events-none fixed left-0 top-0 opacity-0"
          />
        </header>

        <main>
          <section className="flex flex-col h-svh min-h-[600px] pt-18">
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
            </div>
          </section>

          <section id="guide" tabIndex={-1} aria-labelledby="guide-title" className={sectionClass}>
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

          <section id="steps" tabIndex={-1} aria-labelledby="steps-title" className={sectionClass}>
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

          <section id="faq" tabIndex={-1} aria-labelledby="faq-title" className={sectionClass}>
            <h2 id="faq-title" className={sectionTitleClass}>
              자주 묻는 질문
            </h2>
            <div className="flex flex-col items-start gap-gutter-lg">
              <dl className="flex flex-col gap-gutter-lg">
                {faqs.map(({ term, text }) => (
                  <div key={term} className="flex flex-col gap-1">
                    <dt className="font-title text-title-lg">{term}</dt>
                    <dd className="max-w-[38em] font-body text-[1rem] leading-relaxed text-on-surface-variant text-pretty break-keep">
                      {text}
                    </dd>
                  </div>
                ))}
              </dl>
              <Link
                href="/help"
                className={cn(
                  "inline-flex items-center min-h-11 font-label text-label-lg text-primary hover:underline rounded-xs",
                  focusRing,
                )}
              >
                도움말 전체 보기
              </Link>
            </div>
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

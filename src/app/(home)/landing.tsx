"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { LogoMark } from "@/components/shell/logo-mark";
import { Wordmark } from "@/components/shell/wordmark";
import { Icon } from "@/components/ui/icon";
import { roleHomePath, useAuth } from "@/lib/api/auth-store";
import { cn } from "@/lib/cn";
import { LogoParticles } from "./logo-particles";
import { LOGO_COMPLETE_AT } from "./logo-scene";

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
  { title: "증빙 제출", body: "학생이 실제 활동에 근거한 증빙 자료를 올립니다." },
  { title: "교사 심사", body: "담당 교사가 제출한 증빙을 확인하고 심사합니다." },
  { title: "위원회 심의", body: "인증위원회 심의를 거쳐 최종 점수로 인정됩니다." },
];

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-blue-light";
const controlClass = cn(
  "inline-flex items-center justify-center w-11 h-11 rounded-full border border-white/25 text-white/80 hover:text-white hover:border-white/50 transition-colors duration-state-change",
  focusRing,
);
const primaryLinkClass = cn(
  "inline-flex items-center min-h-13 px-7 rounded-full bg-brand-blue-light text-landing font-label text-title-md font-bold whitespace-nowrap hover:bg-white transition-colors duration-state-change",
  focusRing,
);
const sectionTitleClass =
  "font-display font-bold leading-[1.25] tracking-[-0.035em] text-[clamp(1.625rem,3.6vw,2.75rem)] text-balance";

/** 로그인 전에 보이는 메인 화면. 이미 로그인한 사용자는 자기 대시보드로 보낸다. */
export function Landing() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const stageRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const slotRef = useRef<HTMLSpanElement>(null);
  const logoRef = useRef<SVGSVGElement>(null);
  const nameRef = useRef<HTMLSpanElement>(null);
  const reducedMotion = useReducedMotion();
  const [pausedByUser, setPausedByUser] = useState<boolean | null>(null);
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (isLoading || !user) return;
    router.replace(user.must_change_password ? "/change-password" : roleHomePath(user.role));
  }, [isLoading, user, router]);

  // 로그인 여부를 알기 전에는 배경만 보여, 대시보드로 가는 사용자에게 메인 화면이 번쩍이지 않게 한다.
  const ready = !isLoading && !user;
  const paused = pausedByUser ?? reducedMotion;

  return (
    <div className="min-h-svh bg-landing text-landing-text">
      {ready ? null : (
        <p role="status" className="sr-only">
          불러오는 중입니다…
        </p>
      )}
      <div
        className={cn(
          "transition-opacity duration-700",
          ready ? "opacity-100" : "invisible opacity-0",
        )}
      >
        <header
          ref={headerRef}
          className="fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-gutter-md h-18 px-5 md:px-[6%] border-b border-transparent transition-colors duration-surface-enter data-docked:bg-landing data-docked:border-white/10"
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
                "inline-flex items-center min-h-11 font-label text-label-lg whitespace-nowrap hover:text-brand-blue-light transition-colors duration-state-change rounded-xs",
                focusRing,
              )}
            >
              인증제 소개
            </a>
            <Link
              href="/login"
              className={cn(
                "inline-flex items-center min-h-11 px-5 rounded-full border border-white/30 font-label text-label-lg whitespace-nowrap hover:border-white/60 transition-colors duration-state-change",
                focusRing,
              )}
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
          <section className="relative isolate flex flex-col h-svh min-h-[600px] pt-18 overflow-hidden bg-[radial-gradient(ellipse_at_50%_36%,var(--color-landing-glow),transparent_58%)]">
            {ready ? (
              <LogoParticles
                key={run}
                stageRef={stageRef}
                headerRef={headerRef}
                slotRef={slotRef}
                logoRef={logoRef}
                nameRef={nameRef}
                paused={paused}
                reducedMotion={reducedMotion}
                startAt={run === 0 && reducedMotion ? LOGO_COMPLETE_AT : 0}
              />
            ) : null}
            <div ref={stageRef} className="flex-1 min-h-0" />
            <div className="shrink-0 flex flex-col items-center px-5 pt-gutter-lg text-center">
              <p className="font-label text-label-lg text-brand-blue-light">
                마이스터 역량인증제 포털
              </p>
              <h1 className="mt-3 mb-7 font-display font-bold leading-[1.2] tracking-[-0.04em] text-[clamp(1.625rem,min(5.4vw,6.4svh),4rem)] text-balance">
                나의 가능성이 <span className="text-brand-gold">성취로</span> 영글다.
              </h1>
              <div className="flex items-center gap-gutter-lg">
                <Link href="/login" className={primaryLinkClass}>
                  나의 성장 시작하기
                </Link>
                <Link
                  href="/signup"
                  className={cn(
                    "inline-flex items-center min-h-11 font-label text-label-lg whitespace-nowrap underline decoration-white/40 underline-offset-8 hover:decoration-white transition-colors duration-state-change rounded-xs",
                    focusRing,
                  )}
                >
                  회원가입
                </Link>
              </div>
            </div>
            <div className="shrink-0 flex justify-end gap-gutter-sm px-5 md:px-[6%] pt-gutter-lg pb-5">
              <button
                type="button"
                aria-label="애니메이션 처음부터 다시 보기"
                onClick={() => {
                  setRun((value) => value + 1);
                  setPausedByUser(false);
                }}
                className={controlClass}
              >
                <Icon name="replay" className="text-[20px]" />
              </button>
              <button
                type="button"
                aria-label={paused ? "애니메이션 재생" : "애니메이션 일시 정지"}
                onClick={() => setPausedByUser(!paused)}
                className={controlClass}
              >
                <Icon name={paused ? "play_arrow" : "pause"} className="text-[20px]" />
              </button>
            </div>
          </section>

          <section
            id="guide"
            aria-labelledby="guide-title"
            className="scroll-mt-18 grid gap-x-16 gap-y-10 lg:grid-cols-[5fr_6fr] px-5 md:px-[6%] py-20 md:py-32"
          >
            <div>
              <h2 id="guide-title" className={sectionTitleClass}>
                학교에서 쌓은 경험을 다섯 가지 역량으로
              </h2>
              <p className="mt-5 max-w-[34em] font-body text-[1.0625rem] leading-relaxed text-landing-text/80 text-pretty">
                프로젝트, 대회, 자격증 등 학교에서 쌓은 경험을 기록하고 역량별 성장을 확인하는
                제도입니다.
              </p>
            </div>
            <ul className="border-t border-white/15">
              {areas.map((area) => (
                <li
                  key={area}
                  className="py-5 md:py-6 border-b border-white/15 font-title font-semibold tracking-[-0.02em] text-[clamp(1.25rem,2.2vw,1.75rem)]"
                >
                  {area}
                </li>
              ))}
            </ul>
          </section>

          <section
            aria-labelledby="steps-title"
            className="px-5 md:px-[6%] py-20 md:py-32 bg-landing-raised"
          >
            <h2 id="steps-title" className={sectionTitleClass}>
              기록이 점수가 되기까지
            </h2>
            <ol className="mt-10 md:mt-14 grid gap-10 md:grid-cols-3">
              {steps.map(({ title, body }, index) => (
                <li key={title}>
                  <span
                    aria-hidden="true"
                    className="flex items-center gap-3 font-title text-title-lg text-brand-gold after:flex-1 after:h-px after:bg-white/15"
                  >
                    {index + 1}
                  </span>
                  <h3 className="mt-5 font-title text-headline-md">{title}</h3>
                  <p className="mt-2 max-w-[24em] font-body text-[1rem] leading-relaxed text-landing-text/80 text-pretty">
                    {body}
                  </p>
                </li>
              ))}
            </ol>
          </section>

          <section className="flex flex-col items-center gap-8 px-5 py-24 md:py-36 text-center">
            <h2 className={sectionTitleClass}>오늘의 경험부터 기록해 보세요.</h2>
            <Link href="/login" className={primaryLinkClass}>
              나의 성장 시작하기
            </Link>
          </section>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-x-gutter-lg gap-y-gutter-xs px-5 md:px-[6%] py-gutter-lg border-t border-white/10 font-body text-body-sm text-landing-text/75">
          <span>부산소프트웨어마이스터고등학교</span>
          <span className="flex gap-gutter-md">
            <Link href="/terms" className={cn("py-1 hover:text-white rounded-xs", focusRing)}>
              이용약관
            </Link>
            <Link href="/privacy" className={cn("py-1 hover:text-white rounded-xs", focusRing)}>
              개인정보처리방침
            </Link>
          </span>
        </footer>
      </div>
    </div>
  );
}

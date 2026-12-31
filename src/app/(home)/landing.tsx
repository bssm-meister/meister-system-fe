"use client";

import Link from "next/link";
import { Suspense, useRef, useSyncExternalStore } from "react";
import { LogoMark } from "@/components/shell/logo-mark";
import { Wordmark } from "@/components/shell/wordmark";
import { commonAnswers } from "@/components/help/common-answers";
import { buttonClass } from "@/components/ui/button";
import { useAuth } from "@/lib/api/auth-store";
import { cn } from "@/lib/cn";
import { AreaList, totalPoints } from "./area-list";
import { GradeCriteriaButtons } from "./grade-criteria";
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

const benefits = [
  { title: "장학금", body: "학교로 들어오는 각종 장학금을 받을 학생을 선발합니다." },
  {
    title: "교외 대회 학생 대표",
    body: "SW마이스터고 연합 해커톤과 각종 해커톤에 나갈 학생을 선발합니다.",
  },
  {
    title: "해외 프로그램",
    body: "우수학생 글로벌 SW역량강화 프로그램 등에 참가할 학생을 선발합니다.",
  },
  {
    title: "인턴십",
    body: "지원자가 많이 몰리면 해당 기업에 추천할 학생을 정하는 기준으로 씁니다.",
  },
  {
    title: "인증서 발급",
    body: "모든 영역에서 A등급 이상을 받으면 졸업할 때 마이스터 역량 인증서를 받습니다.",
  },
];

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
const leadClass =
  "max-w-[36em] font-body text-[1.125rem] leading-relaxed text-on-surface text-pretty break-keep";
/** 이름과 설명을 나란히 두는 줄. 구역마다 설명이 같은 자리에서 시작한다. */
const rowClass = "grid sm:grid-cols-[11rem_1fr] gap-x-gutter-lg gap-y-1";
const rowTextClass =
  "max-w-[34em] font-body text-[1rem] leading-relaxed text-on-surface-variant text-pretty break-keep";

/** 로그인 전에 보이는 메인 화면. 로그인 창도 이 위에 띄운다. */
export function Landing() {
  const { user, isLoading, connectionFailed, retryConnection } = useAuth();
  const stageRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const slotRef = useRef<HTMLSpanElement>(null);
  const logoRef = useRef<SVGSVGElement>(null);
  const nameRef = useRef<HTMLSpanElement>(null);
  const reducedMotion = useReducedMotion();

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
            {user ? "화면을 여는 중입니다…" : "로그인 상태를 확인하는 중입니다…"}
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

          <section id="about" tabIndex={-1} aria-labelledby="about-title" className={sectionClass}>
            <h2 id="about-title" className={sectionTitleClass}>
              인증제 개요
            </h2>
            <div className="flex flex-col gap-gutter-sm">
              <p className={leadClass}>
                학생이 입학부터 졸업까지 성취해야 할 전공 기술, 인성, 외국어 등의 적정 수준을 정하고,
                이를 달성한 학생에게 학교장 명의의 인증서를 수여하는 제도입니다.
              </p>
              <p className={leadClass}>인증서는 학생의 역량을 대외적으로 보증합니다.</p>
            </div>
          </section>

          <section
            id="benefits"
            tabIndex={-1}
            aria-labelledby="benefits-title"
            className={sectionClass}
          >
            <h2 id="benefits-title" className={sectionTitleClass}>
              인증 혜택 및 활용
            </h2>
            <div className="flex flex-col gap-gutter-lg">
              <p className={leadClass}>인증 결과는 학생을 선발하거나 추천할 때 활용합니다.</p>
              <dl className="flex flex-col gap-gutter-lg">
                {benefits.map(({ title, body }) => (
                  <div key={title} className={rowClass}>
                    <dt className="font-title text-title-lg">{title}</dt>
                    <dd className={rowTextClass}>{body}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          <section id="guide" tabIndex={-1} aria-labelledby="guide-title" className={sectionClass}>
            <h2 id="guide-title" className={sectionTitleClass}>
              인증 영역
            </h2>
            <div>
              <AreaList />
              <p className="mt-gutter-md max-w-[38em] font-body text-[1rem] leading-relaxed text-on-surface-variant text-pretty break-keep">
                모두 합쳐 {totalPoints}점입니다. 평가 항목과 세부 배점은 학년마다 다릅니다. 로그인하면
                내 영역별 점수와 등급을 볼 수 있습니다.
              </p>
              <div className="mt-gutter-lg">
                <GradeCriteriaButtons />
              </div>
            </div>
          </section>

          <section id="steps" tabIndex={-1} aria-labelledby="steps-title" className={sectionClass}>
            <h2 id="steps-title" className={sectionTitleClass}>
              인정 절차
            </h2>
            <ol className="flex flex-col gap-gutter-lg">
              {steps.map(({ title, body }, index) => (
                <li key={title} className={rowClass}>
                  <h3 className="font-title text-title-lg tabular-nums">
                    {index + 1}. {title}
                  </h3>
                  <p className={rowTextClass}>{body}</p>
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

"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";
import { loginPath } from "@/lib/login-redirect";
import { openLogin } from "./home-login";

const sections = [
  { id: "about", label: "인증제 개요" },
  { id: "benefits", label: "인증 혜택" },
  { id: "guide", label: "인증 영역" },
  { id: "steps", label: "인정 절차" },
  { id: "faq", label: "FAQ" },
];

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-4 outline-primary";

/** 메인 화면 상단바의 메뉴. 좁은 화면에서는 구역 링크를 메뉴 버튼 안에 접어 둔다. */
export function MainNav({ reducedMotion }: { reducedMotion: boolean }) {
  const [isOpen, setIsOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!isOpen) return;
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !navRef.current?.contains(event.target)) setIsOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      menuButtonRef.current?.focus();
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  function goTo(event: React.MouseEvent, id: string) {
    const section = document.getElementById(id);
    if (!section) return;
    event.preventDefault();
    setIsOpen(false);
    section.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
    // 키보드로 왔으면 이어서 그 구역부터 읽는다.
    section.focus({ preventScroll: true });
  }

  return (
    <nav
      ref={navRef}
      aria-label="메인 메뉴"
      className="flex items-center gap-gutter-xs md:gap-gutter-lg"
    >
      <ul className="flex items-center gap-gutter-lg max-md:hidden">
        {sections.map(({ id, label }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              onClick={(event) => goTo(event, id)}
              className={cn(
                "inline-flex items-center min-h-11 px-gutter-xs font-label text-label-lg whitespace-nowrap hover:text-primary transition-colors duration-state-change rounded-xs",
                focusRing,
              )}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
      <Link
        href={loginPath()}
        onNavigate={openLogin}
        aria-haspopup="dialog"
        className={buttonClass({ variant: "secondary", size: "cta" })}
      >
        로그인
      </Link>
      <button
        ref={menuButtonRef}
        type="button"
        aria-label={isOpen ? "메뉴 닫기" : "메뉴 열기"}
        aria-expanded={isOpen}
        aria-controls={menuId}
        onClick={() => setIsOpen((open) => !open)}
        className={cn(
          "w-11 h-11 -mr-2 inline-flex items-center justify-center rounded-full hover:bg-surface-container md:hidden",
          focusRing,
        )}
      >
        <Icon name={isOpen ? "close" : "menu"} className="text-[24px]" />
      </button>
      <ul
        id={menuId}
        hidden={!isOpen}
        className="absolute inset-x-0 top-full px-5 py-gutter-xs bg-surface-container-low border-b border-outline-variant/40 shadow-md md:hidden"
      >
        {sections.map(({ id, label }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              onClick={(event) => goTo(event, id)}
              className={cn(
                "flex items-center min-h-12 font-label text-label-lg rounded-xs",
                focusRing,
              )}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

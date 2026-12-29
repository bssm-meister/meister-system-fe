"use client";

import { useEffect, useRef } from "react";
import { LOGO } from "@/lib/logo";
import { createLogoScene, LOGO_COMPLETE_AT, smooth } from "./logo-scene";

type LogoParticlesProps = {
  /** 메인 화면에서 로고가 크게 놓일 자리 */
  stageRef: React.RefObject<HTMLElement | null>;
  /** 화면 위에 고정된 상단바 */
  headerRef: React.RefObject<HTMLElement | null>;
  /** 상단바에서 로고가 작게 들어갈 자리 */
  slotRef: React.RefObject<HTMLElement | null>;
  /** 상단바로 올라가며 입자를 대신할 로고 이미지 */
  logoRef: React.RefObject<SVGSVGElement | null>;
  /** 로고가 들어오면 오른쪽으로 비켜 주는 서비스 이름 */
  nameRef: React.RefObject<HTMLElement | null>;
  /** 움직임을 줄인 환경에서는 처음부터 다 모인 모양을 보인다. */
  reducedMotion: boolean;
};

/** 메인 화면 높이에서 이만큼 스크롤하면 로고가 상단바에 도착한다. 페이지가 짧으면 끝에 닿기 전에 도착한다. */
const TRAVEL = 0.55;
/** 상단바에서 로고와 이름 사이의 간격 */
const NAME_GAP = 10;
/** 장면을 트는 빠르기. 3초쯤이면 다 모인다. */
const SPEED = 1.5;

/**
 * 입자가 모여 만든 로고. 스크롤하면 좌상단으로 옮겨 가면서 로고 이미지로 바뀐다.
 * 매 프레임 바뀌는 값이라 React 상태를 거치지 않고 스타일을 바로 고친다.
 */
export function LogoParticles({
  stageRef,
  headerRef,
  slotRef,
  logoRef,
  nameRef,
  reducedMotion,
}: LogoParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const timeRef = useRef(0);
  const renderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    const header = headerRef.current;
    const slot = slotRef.current;
    const logo = logoRef.current;
    const name = nameRef.current;
    if (!canvas || !stage || !header || !slot || !logo || !name) return;
    const scene = createLogoScene(canvas);
    if (reducedMotion) timeRef.current = LOGO_COMPLETE_AT;

    // 가운데 자리는 문서 기준, 상단바 자리는 화면 기준 좌표다.
    let from = { x: 0, y: 0, size: 1 };
    let to = { x: 0, y: 0, size: 1 };
    let travelDistance = 1;

    function measure() {
      if (!canvas || !stage || !slot || !logo) return;
      const stageBox = stage.getBoundingClientRect();
      const slotBox = slot.getBoundingClientRect();
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      travelDistance = Math.max(1, Math.min(window.innerHeight * TRAVEL, scrollable * 0.9));
      from = {
        x: stageBox.left + stageBox.width / 2,
        y: stageBox.top + window.scrollY + stageBox.height / 2,
        size: Math.min(stageBox.width * 0.62, stageBox.height * 0.78, 360),
      };
      to = {
        x: slotBox.left + slotBox.width / 2,
        y: slotBox.top + slotBox.height / 2,
        size: slotBox.width,
      };
      // 큰 크기로 두고 줄여야 어느 크기에서나 선명하다.
      logo.style.width = `${from.size}px`;
      logo.style.height = `${from.size}px`;
      scene?.resize();
    }

    function render() {
      if (!logo || !name || !header) return;
      const scrollY = Math.max(0, window.scrollY);
      const progress = Math.min(1, scrollY / travelDistance);
      // 움직임을 줄인 환경에서는 날아가지 않고, 큰 로고가 화면을 벗어날 때 상단바에 나타난다.
      const travel = reducedMotion ? (progress < 1 ? 0 : 1) : 1 - (1 - progress) ** 2;
      const mix = (a: number, b: number) => a + (b - a) * travel;

      // 먼저 작아지며 왼쪽으로 간 다음 올라와야 이름 위를 가로지르지 않는다.
      const x = to.x + (from.x - to.x) * (1 - travel) ** 2;
      const y = mix(reducedMotion ? from.y - scrollY : from.y, to.y);
      const size = to.size + (from.size - to.size) * (1 - travel) ** 1.5;
      // 가운데에서는 입자 모양 그대로 있다가 상단바에 닿기 전에 로고 이미지로 바뀐다.
      // 둘 다 옅어지는 순간이 없도록 로고가 진해진 다음에 입자를 지운다.
      const logoAlpha = scene ? smooth((travel - 0.58) / 0.22) : 1;
      const particleAlpha = 1 - smooth((travel - 0.78) / 0.12);

      logo.style.transform = `translate(${x - from.size / 2}px, ${y - from.size / 2}px) scale(${size / from.size})`;
      logo.style.opacity = String(logoAlpha);
      // 이름은 로고가 없을 때 왼쪽 끝에 있다가, 올라오는 로고에 밀려 오른쪽으로 비켜난다.
      const besideLogo = x + size / 2 + NAME_GAP;
      const alone = to.x - to.size / 2;
      const nameX = alone + (besideLogo - alone) * smooth((travel - 0.74) / 0.12);
      name.style.transform = `translateX(${nameX - (to.x + to.size / 2 + NAME_GAP)}px)`;
      header.toggleAttribute("data-docked", travel > 0.97);

      scene?.draw(
        timeRef.current,
        { x: from.x, y: from.y - scrollY },
        { x, y, scale: size / (LOGO.outer * 2) },
        particleAlpha,
      );
    }
    renderRef.current = render;

    // 관찰을 시작할 때도 한 번 불리므로 첫 장면도 여기서 그려진다.
    const observer = new ResizeObserver(() => {
      measure();
      render();
    });
    observer.observe(canvas);
    observer.observe(stage);
    observer.observe(slot);
    window.addEventListener("scroll", render, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", render);
      renderRef.current = null;
    };
  }, [stageRef, headerRef, slotRef, logoRef, nameRef, reducedMotion]);

  useEffect(() => {
    if (reducedMotion) return;
    let last = performance.now();
    let request = requestAnimationFrame(function tick(now) {
      // 다른 탭에 다녀와도 장면이 건너뛰지 않게 한 번에 흐르는 시간을 제한한다.
      timeRef.current += Math.min(0.06, Math.max(0, now - last) / 1000) * SPEED;
      last = now;
      renderRef.current?.();
      if (timeRef.current < LOGO_COMPLETE_AT) request = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(request);
  }, [reducedMotion]);

  // 스크롤과 어긋나 떨리지 않게 화면에 고정한다. 높이는 주소창이 접혀도 변하지 않는 lvh로 둔다.
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 -z-10 w-full h-lvh"
    />
  );
}

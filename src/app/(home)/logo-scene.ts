import { LOGO } from "@/lib/logo";

const TAU = Math.PI * 2;

/** 입자가 다 모여 로고가 완성되는 시점(초). 그 뒤로는 배경만 일렁인다. */
export const LOGO_COMPLETE_AT = 6;

/** 로고 좌표계에서 입자 사이의 간격 */
const GRID = 6;
const AMBIENT_COUNT = 170;
const WAVE_ROWS = 14;

/** 날아다니는 동안의 입자 색. 로고가 완성되면 원래 링 색의 로고로 바뀐다. */
const PARTICLE_COLORS = [LOGO.blue, "#9db4e6", "#eef2fb"];

type Particle = {
  /** 로고 안에서 자리 잡을 위치 */
  x: number;
  y: number;
  /** 점 옆에서 시작해 링을 한 바퀴 도는 순서. 0에서 1 사이. */
  order: number;
  delay: number;
  angle: number;
  spread: number;
  size: number;
  color: number;
};

function createRandom(seed: number) {
  let value = seed;
  return () => (value = (value * 16807) % 2147483647) / 2147483647;
}

export function smooth(value: number) {
  const n = Math.min(1, Math.max(0, value));
  return n * n * (3 - 2 * n);
}

function createParticles(random: () => number): Particle[] {
  const { outer, inner, dot } = LOGO;
  const particles: Particle[] = [];

  for (let gridY = -outer; gridY < outer; gridY += GRID) {
    for (let gridX = -outer; gridX < outer; gridX += GRID) {
      const x = gridX + random() * GRID * 0.5;
      const y = gridY + random() * GRID * 0.5;
      const distance = Math.hypot(x, y);
      if (distance > outer || distance < inner) continue;
      if (Math.hypot(x - dot.x, y - dot.y) < dot.gap) continue;

      const tone = random();
      particles.push({
        x,
        y,
        order: ((Math.atan2(y, x) + Math.PI / 4 + TAU) % TAU) / TAU,
        delay: random(),
        angle: random() * TAU,
        spread: 0.2 + 0.84 * random(),
        size: 0.68 + 0.53 * random(),
        color: tone < 0.6 ? 0 : tone < 0.9 ? 1 : 2,
      });
    }
  }

  // 색이 바뀌는 횟수를 줄이려고 같은 색끼리 모아 그린다.
  return particles.sort((a, b) => a.color - b.color);
}

/** 로고의 중심과 크기. scale은 로고 좌표 1이 화면에서 차지하는 길이다. */
export type LogoPlacement = { x: number; y: number; scale: number };

/** 완성된 로고가 드러난 정도. 0이면 입자만, 1이면 로고만 보인다. */
export function logoReveal(time: number) {
  return smooth((time - 4.7) / 1.15);
}

/** 입자가 모여 로고가 되는 장면. 완성된 로고는 그리지 않고 DOM의 로고에 자리를 넘긴다. */
export function createLogoScene(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  if (!context) return null;
  const g = context;

  const random = createRandom(105);
  const particles = createParticles(random);
  const ambient = Array.from({ length: AMBIENT_COUNT }, () => ({
    x: random() - 0.5,
    y: random() - 0.5,
    size: 0.45 + random(),
  }));

  let width = 0;
  let height = 0;

  function resize() {
    const ratio = Math.min(window.devicePixelRatio, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function circle(x: number, y: number, radius: number, alpha: number) {
    if (alpha <= 0) return;
    g.globalAlpha = Math.min(1, alpha);
    g.beginPath();
    g.arc(x, y, radius, 0, TAU);
    g.fill();
  }

  /** center는 흩어진 입자가 퍼져 있는 중심, logo는 입자가 모일 자리다. */
  function draw(time: number, center: { x: number; y: number }, logo: LogoPlacement, reveal: number) {
    const { scale } = logo;
    const settled = smooth((time - 3.45) / 1.45);
    // 스크롤로 로고가 옮겨 가도 입자가 따라가 모이게 한다.
    const logoX = logo.x - center.x;
    const logoY = logo.y - center.y;

    g.clearRect(0, 0, width, height);
    g.save();
    g.translate(center.x, center.y);

    // 양옆에서 일렁이는 물결
    g.fillStyle = PARTICLE_COLORS[1];
    for (let row = 0; row < WAVE_ROWS; row++) {
      for (let x = -width / 2; x < width / 2; x += 8) {
        const n = x / width;
        const y =
          height *
            (0.065 * Math.sin(n * 8 + time * 0.9 + row * 0.12) +
              0.055 * Math.cos(n * 11 - time * 0.65 + row * 0.14)) +
          (row - WAVE_ROWS / 2) * 4;
        circle(x, y, 0.85, 0.3 * smooth((Math.abs(n) - 0.17) / 0.28));
      }
    }

    // 링이 되는 입자
    let color = -1;
    for (const p of reveal < 1 ? particles : []) {
      const gathered = smooth((time - 0.12 - 1.45 * p.order - p.delay * 0.77) / 1.95);
      const away = 1 - gathered;
      const angle = p.angle + away * 2.45 + 0.53 * time;
      const x = (logoX + p.x * scale) * gathered + away * width * 0.62 * p.spread * Math.cos(angle);
      const y = (logoY + p.y * scale) * gathered + away * height * 0.47 * p.spread * Math.sin(angle);
      const glow = 0.73 + 0.27 * Math.cos(p.order * TAU * 2 - time * 3 + p.delay);

      if (p.color !== color) {
        color = p.color;
        g.fillStyle = PARTICLE_COLORS[color];
      }
      circle(
        x,
        y,
        Math.max(0.68, 2.6 * scale) * p.size,
        (0.28 + 0.71 * gathered) * glow * (1 - reveal),
      );
    }

    // 배경에 떠 있는 먼지
    g.fillStyle = PARTICLE_COLORS[1];
    ambient.forEach((p, i) => {
      circle(
        width * p.x + Math.sin(time + i) * 9,
        height * p.y + Math.cos(time + i) * 12,
        p.size,
        0.18 + 0.12 * Math.sin(time + i),
      );
    });

    // 링 둘레를 돌다가 마지막에 제자리를 찾는 점
    if (reveal < 1) {
      const { dot, outer, gold } = LOGO;
      const orbiting = 1 - settled;
      g.shadowBlur = 20 * (1 - reveal);
      g.shadowColor = gold;
      g.fillStyle = gold;
      circle(
        logoX + (dot.x * settled + Math.cos(time * 1.7) * outer * 1.2 * orbiting) * scale,
        logoY + (dot.y * settled + Math.sin(time * 1.7) * outer * 0.8 * orbiting) * scale,
        (16 + (dot.r - 16) * settled) * scale,
        smooth(time / 0.65) * (1 - smooth((reveal - 0.7) / 0.3)),
      );
    }

    g.restore();
  }

  return { resize, draw };
}

export type LogoScene = NonNullable<ReturnType<typeof createLogoScene>>;

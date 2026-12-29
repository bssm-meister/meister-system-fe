import { LOGO } from "@/lib/logo";

const TAU = Math.PI * 2;

/** 입자가 다 모여 로고 모양이 되는 시점. 장면은 여기서 멈추고 그 모양이 남는다. */
export const LOGO_COMPLETE_AT = 4.9;

/** 로고 좌표계에서 입자 사이의 간격 */
const GRID = 6;

/** 입자 반지름의 기준. 로고 좌표계의 길이다. */
const PARTICLE_RADIUS = 2.6;

/** 링을 이루는 입자의 색 */
const PARTICLE_COLORS = [LOGO.blue, "#9db4e6"];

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
        color: tone < 0.65 ? 0 : 1,
      });
    }
  }

  // 색이 바뀌는 횟수를 줄이려고 같은 색끼리 모아 그린다.
  return particles.sort((a, b) => a.color - b.color);
}

/** 로고의 중심과 크기. scale은 로고 좌표 1이 화면에서 차지하는 길이다. */
export type LogoPlacement = { x: number; y: number; scale: number };

/** 다 모인 입자를 색마다 한 번에 칠할 수 있게 묶는다. 스크롤하는 동안 수천 개를 따로 그리지 않는다. */
function createAssembledPaths(particles: Particle[]) {
  return PARTICLE_COLORS.map((_, color) => {
    const path = new Path2D();
    for (const p of particles) {
      if (p.color !== color) continue;
      const radius = PARTICLE_RADIUS * p.size;
      path.moveTo(p.x + radius, p.y);
      path.arc(p.x, p.y, radius, 0, TAU);
    }
    return path;
  });
}

/** 입자가 모여 로고가 되는 장면. 화면에 고정된 캔버스에 그리므로 좌표는 모두 화면 기준이다. */
export function createLogoScene(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  if (!context) return null;
  const g = context;

  const random = createRandom(105);
  const particles = createParticles(random);
  const assembled = createAssembledPaths(particles);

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

  /** 다 모인 뒤의 모양 */
  function drawAssembled({ x, y, scale }: LogoPlacement, alpha: number) {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    g.globalAlpha = alpha;
    assembled.forEach((path, color) => {
      g.fillStyle = PARTICLE_COLORS[color];
      g.fill(path);
    });
    g.fillStyle = LOGO.gold;
    circle(LOGO.dot.x, LOGO.dot.y, LOGO.dot.r, alpha);
    g.restore();
  }

  /**
   * center는 흩어진 입자가 퍼져 있는 중심, logo는 입자가 모일 자리다.
   * alpha는 입자가 보이는 정도로, 로고 이미지로 바뀌는 동안 1에서 0이 된다.
   */
  function draw(time: number, center: { x: number; y: number }, logo: LogoPlacement, alpha: number) {
    g.clearRect(0, 0, width, height);
    if (alpha <= 0) return;
    if (time >= LOGO_COMPLETE_AT) {
      drawAssembled(logo, alpha);
      return;
    }

    const { scale } = logo;
    const settled = smooth((time - 3.45) / 1.45);
    // 스크롤로 로고가 옮겨 가도 입자가 따라가 모이게 한다.
    const logoX = logo.x - center.x;
    const logoY = logo.y - center.y;

    g.save();
    g.translate(center.x, center.y);

    // 링이 되는 입자
    let color = -1;
    for (const p of particles) {
      const gathered = smooth((time - 0.12 - 1.45 * p.order - p.delay * 0.77) / 1.95);
      const away = 1 - gathered;
      const angle = p.angle + away * 2.45 + 0.53 * time;
      const x = (logoX + p.x * scale) * gathered + away * width * 0.62 * p.spread * Math.cos(angle);
      const y = (logoY + p.y * scale) * gathered + away * height * 0.47 * p.spread * Math.sin(angle);

      if (p.color !== color) {
        color = p.color;
        g.fillStyle = PARTICLE_COLORS[color];
      }
      circle(
        x,
        y,
        Math.max(0.68, PARTICLE_RADIUS * scale) * p.size,
        (0.28 + 0.72 * gathered) * alpha,
      );
    }

    // 링 둘레를 돌다가 마지막에 제자리를 찾는 점
    const { dot, outer, gold } = LOGO;
    const orbiting = 1 - settled;
    g.fillStyle = gold;
    circle(
      logoX + (dot.x * settled + Math.cos(time * 1.7) * outer * 1.2 * orbiting) * scale,
      logoY + (dot.y * settled + Math.sin(time * 1.7) * outer * 0.8 * orbiting) * scale,
      (16 + (dot.r - 16) * settled) * scale,
      smooth(time / 0.65) * alpha,
    );

    g.restore();
  }

  return { resize, draw };
}

export type LogoScene = NonNullable<ReturnType<typeof createLogoScene>>;

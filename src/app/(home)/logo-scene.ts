import { LOGO } from "@/lib/logo";

const TAU = Math.PI * 2;

/** 알갱이가 다 모여 로고 모양이 되는 시점(초) */
export const LOGO_COMPLETE_AT = 3.1;

/** 로고 좌표계에서 알갱이 사이의 간격 */
const GRID = 9;
/** 알갱이 반지름의 기준. 로고 좌표계의 길이다. */
const PARTICLE_RADIUS = 3.5;
/** 링을 이루는 알갱이의 색 */
const PARTICLE_COLORS = [LOGO.blue, "#9db4e6"];

/** 알갱이 하나가 먼 곳에서 제자리까지 오는 데 걸리는 시간(초) */
const TRAVEL_TIME = 2.2;
/** 날아오는 길이 휘는 정도. 모두 같은 쪽으로 조금씩 휜다. */
const BEND = 0.55;
/** 출발할 때 서서히 나타나는 시간(초) */
const FADE_TIME = 0.35;

/** 다 모인 뒤에 알갱이가 제자리 둘레를 떠다니는 거리. 로고 좌표계의 길이다. */
const DRIFT = 9;

/** 커서가 알갱이를 미는 범위와 밀리는 거리. 로고 좌표계의 길이다. */
const POINTER_REACH = 420;
const POINTER_PUSH = 95;
/** 밀리고 돌아오는 빠르기. 클수록 커서를 바짝 따라간다. */
const POINTER_EASE = 9;

/** 옅은 알갱이를 몇 단계로 나눠 그릴지. 같은 단계끼리 한 번에 칠한다. */
const ALPHA_STEPS = 6;

type Particle = {
  /** 제자리. 링의 중심에서 잰 거리와 방향 */
  radius: number;
  angle: number;
  /** 늦게 출발하는 시간(초) */
  lag: number;
  /** 출발하는 곳. 화면 모서리까지의 거리를 1로 둔 좌표다. */
  startX: number;
  startY: number;
  /** 출발할 때의 크기 차이. 크면 앞쪽에서, 작으면 뒤쪽에서 날아오는 것처럼 보인다. */
  depth: number;
  /** 다 모인 뒤에 저마다 다르게 떠다니게 하는 값과 그 빠르기 */
  phase: number;
  pace: number;
  /** 커서에 밀리는 정도와 비껴 나는 각도. 저마다 달라야 가장자리에 뭉치지 않고 흩어진다. */
  loose: number;
  swerve: number;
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

/** 빠르게 날아와 길게 늦추며 멈춘다. 남은 거리를 1에서 0으로 돌려준다. */
function remaining(time: number, duration: number) {
  return (1 - Math.min(1, Math.max(0, time / duration))) ** 3;
}

function createParticles(random: () => number): Particle[] {
  const { outer, inner, dot } = LOGO;
  const particles: Particle[] = [];

  for (let gridY = -outer; gridY < outer; gridY += GRID) {
    for (let gridX = -outer; gridX < outer; gridX += GRID) {
      const x = gridX + random() * GRID * 0.5;
      const y = gridY + random() * GRID * 0.5;
      const radius = Math.hypot(x, y);
      if (radius > outer || radius < inner) continue;
      if (Math.hypot(x - dot.x, y - dot.y) < dot.gap) continue;

      // 대체로 제자리와 같은 쪽에서 오지만, 몇몇은 반대쪽에서 가운데를 가로질러 온다.
      const angle = Math.atan2(y, x);
      const bearing = angle + (random() + random() + random() - 1.5) * 3.2;
      const distance = 0.5 + 0.8 * random();
      particles.push({
        radius,
        angle,
        lag: 0.85 * random(),
        startX: distance * Math.cos(bearing),
        startY: distance * Math.sin(bearing),
        depth: random() ** 2 * 2.4 - 0.4,
        phase: random() * TAU,
        pace: 0.8 + 0.8 * random(),
        loose: 0.35 + 1.3 * random(),
        swerve: (random() - 0.5) * 2.4,
        size: 0.68 + 0.53 * random(),
        color: random() < 0.65 ? 0 : 1,
      });
    }
  }
  return particles;
}

/** 로고의 중심과 크기. scale은 로고 좌표 1이 화면에서 차지하는 길이다. */
export type LogoPlacement = { x: number; y: number; scale: number };

type Frame = {
  /** 장면이 시작된 뒤 흐른 시간과, 앞 장면에서 흐른 시간(초) */
  time: number;
  delta: number;
  logo: LogoPlacement;
  /** 알갱이가 보이는 정도. 로고 이미지로 바뀌는 동안 1에서 0이 된다. */
  alpha: number;
  /** 화면에서 커서가 있는 곳 */
  pointer: { x: number; y: number } | null;
  /** 다 모인 뒤의 잔잔한 움직임. 움직임을 줄인 환경에서는 끈다. */
  alive: boolean;
};

/** 알갱이가 모여 로고가 되는 장면. 화면에 고정된 캔버스에 그리므로 좌표는 모두 화면 기준이다. */
export function createLogoScene(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  if (!context) return null;
  const g = context;

  const particles = createParticles(createRandom(105));
  const count = particles.length;
  const drawX = new Float32Array(count);
  const drawY = new Float32Array(count);
  const drawRadius = new Float32Array(count);
  const drawStep = new Uint8Array(count);
  // 커서에 밀려난 거리. 맨 끝은 노란 점이다.
  const pushedX = new Float32Array(count + 1);
  const pushedY = new Float32Array(count + 1);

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

  function draw({ time, delta, logo, alpha, pointer, alive }: Frame) {
    g.clearRect(0, 0, width, height);
    if (alpha <= 0) return;

    const { scale } = logo;
    const { dot } = LOGO;
    const pointerX = pointer ? (pointer.x - logo.x) / scale : 0;
    const pointerY = pointer ? (pointer.y - logo.y) / scale : 0;
    const follow = 1 - Math.exp(-delta * POINTER_EASE);
    // 화면 가운데에서 모서리까지의 거리
    const edge = Math.hypot(width, height) / 2 / scale;
    const baseRadius = Math.max(0.68, PARTICLE_RADIUS * scale);
    const waveTime = alive ? time : 0;
    const wave = alive ? 1 : 0;

    const used = new Uint8Array(ALPHA_STEPS + 1);
    for (let i = 0; i < count; i += 1) {
      const p = particles[i];
      const away = remaining(time - p.lag, TRAVEL_TIME);
      const settled = wave * (1 - away);
      // 링을 따라 도는 물결에 저마다의 떠다님을 더한다.
      const radius = p.radius + settled * 4 * Math.sin(5 * p.angle - 1.3 * waveTime);
      const homeX =
        radius * Math.cos(p.angle) +
        settled * DRIFT * Math.sin(p.pace * waveTime + p.phase);
      const homeY =
        radius * Math.sin(p.angle) +
        settled * DRIFT * Math.cos(0.8 * p.pace * waveTime + 2 * p.phase);
      // 출발점에서 제자리까지 살짝 휘어 들어온다.
      const fromX = p.startX * edge - homeX;
      const fromY = p.startY * edge - homeY;
      const cos = away * Math.cos(BEND * away);
      const sin = away * Math.sin(BEND * away);
      const x = homeX + fromX * cos + fromY * sin;
      const y = homeY + fromY * cos - fromX * sin;

      let targetX = 0;
      let targetY = 0;
      if (pointer) {
        const dx = x - pointerX;
        const dy = y - pointerY;
        const distance = Math.hypot(dx, dy);
        if (distance < POINTER_REACH && distance > 0.01) {
          const push = (POINTER_PUSH * p.loose * (1 - distance / POINTER_REACH) ** 2) / distance;
          const cosPush = push * Math.cos(p.swerve);
          const sinPush = push * Math.sin(p.swerve);
          targetX = dx * cosPush - dy * sinPush;
          targetY = dy * cosPush + dx * sinPush;
        }
      }
      pushedX[i] += (targetX - pushedX[i]) * follow;
      pushedY[i] += (targetY - pushedY[i]) * follow;

      drawX[i] = logo.x + (x + pushedX[i]) * scale;
      drawY[i] = logo.y + (y + pushedY[i]) * scale;
      drawRadius[i] = baseRadius * p.size * (1 + p.depth * Math.sqrt(away));
      const fade = smooth((time - p.lag) / FADE_TIME);
      const step = Math.round(ALPHA_STEPS * fade * (1 - 0.6 * Math.sqrt(away)));
      drawStep[i] = step;
      used[step] = 1;
    }

    // 색과 진하기가 같은 알갱이를 모아 한 번에 칠한다.
    PARTICLE_COLORS.forEach((color, colorIndex) => {
      g.fillStyle = color;
      for (let step = 1; step <= ALPHA_STEPS; step += 1) {
        if (!used[step]) continue;
        g.globalAlpha = (alpha * step) / ALPHA_STEPS;
        g.beginPath();
        for (let i = 0; i < count; i += 1) {
          if (drawStep[i] !== step || particles[i].color !== colorIndex) continue;
          g.moveTo(drawX[i] + drawRadius[i], drawY[i]);
          g.arc(drawX[i], drawY[i], drawRadius[i], 0, TAU);
        }
        g.fill();
      }
    });

    // 링이 열린 쪽에서 마지막으로 날아와 그 자리를 채우는 점
    const away = remaining(time - 0.8, TRAVEL_TIME);
    const angle = Math.atan2(dot.y, dot.x) - BEND * away;
    const distance =
      Math.hypot(dot.x, dot.y) + edge * away + wave * (1 - away) * 6 * Math.sin(0.9 * waveTime);
    const x = distance * Math.cos(angle);
    const y = distance * Math.sin(angle);
    let targetX = 0;
    let targetY = 0;
    if (pointer) {
      const dx = x - pointerX;
      const dy = y - pointerY;
      const near = Math.hypot(dx, dy);
      const reach = dot.r + POINTER_REACH * 0.45;
      if (near < reach && near > 0.01) {
        // 점의 한가운데에서는 밀 방향이 없으므로 서서히 0이 되게 한다.
        const push = (40 * (1 - near / reach) * Math.min(1, near / dot.r)) / near;
        targetX = dx * push;
        targetY = dy * push;
      }
    }
    pushedX[count] += (targetX - pushedX[count]) * follow;
    pushedY[count] += (targetY - pushedY[count]) * follow;

    g.fillStyle = LOGO.gold;
    g.globalAlpha = alpha;
    g.beginPath();
    g.arc(
      logo.x + (x + pushedX[count]) * scale,
      logo.y + (y + pushedY[count]) * scale,
      dot.r * (1 - 0.6 * Math.sqrt(away)) * scale,
      0,
      TAU,
    );
    g.fill();
    g.globalAlpha = 1;
  }

  return { resize, draw };
}

export type LogoScene = NonNullable<ReturnType<typeof createLogoScene>>;

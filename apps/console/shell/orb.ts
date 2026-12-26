// The glowing core: a glass sphere with turning points of light inside it.
import { body, glow, rim } from './orb-glass.ts';
import { type Core, ICE, ring } from './orb-ring.ts';
import { rng } from './random.ts';

const TURN = Math.PI * 2;

function points() {
  const next = rng(7);
  return Array.from({ length: 340 }, () => {
    const u = next() * 2 - 1;
    const theta = next() * TURN;
    const reach = Math.cbrt(next()) * 0.93;
    const flat = Math.sqrt(1 - u * u);
    const place = { x: reach * flat * Math.cos(theta), y: reach * u };
    const z = reach * flat * Math.sin(theta);
    return { ...place, z, warm: next() < 0.24, size: 0.35 + next() * 1.25, phase: next() * TURN };
  });
}

const POINTS = points();

function swarm({ ctx, x, y, r, dpr }: Core, time: number) {
  const spin = time * 0.00017;
  const [ca, sa, cb, sb] = [Math.cos(spin), Math.sin(spin), Math.cos(0.42), Math.sin(0.42)];
  for (const p of POINTS) {
    const x1 = p.x * ca + p.z * sa;
    const z1 = -p.x * sa + p.z * ca;
    const depth = (p.y * sb + z1 * cb + 1) / 2;
    const alpha = (0.22 + 0.78 * depth) * (0.55 + 0.45 * Math.sin(time * 0.0013 + p.phase));
    const warm = `rgba(255,214,150,${(alpha * 0.9).toFixed(3)})`;
    ctx.fillStyle = p.warm ? warm : `rgba(${ICE},${alpha.toFixed(3)})`;
    ctx.beginPath();
    const size = p.size * dpr * (0.65 + 0.55 * depth);
    ctx.arc(x + x1 * r, y + (p.y * cb - z1 * sb) * r, size, 0, TURN);
    ctx.fill();
  }
}

/** Sizes the canvas around a centre and radius, and answers with what draws one frame. */
export function orb(canvas: HTMLCanvasElement, at: { x: number; y: number; r: number }) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const width = Math.round(at.r * 5.2);
  const height = Math.round(at.r * 3.9);
  const style = { width, height, left: at.x - width / 2, top: at.y - height / 2 };
  for (const [name, size] of Object.entries(style)) canvas.style.setProperty(name, `${size}px`);
  canvas.width = width * dpr;
  canvas.height = height * dpr;

  return (time: number) => {
    if (!ctx) return;
    const centre = { x: canvas.width / 2, y: canvas.height / 2 };
    const core: Core = { ctx, ...centre, r: at.r * dpr, dpr };
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const halo: [number, string][] = [
      [0, `rgba(${ICE},.42)`],
      [0.45, `rgba(${ICE},.12)`],
      [1, `rgba(${ICE},0)`],
    ];
    ctx.fillStyle = glow(core, 0.6, 1.9, halo);
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ring(core, time, false);
    body(core);
    ctx.save();
    ctx.beginPath();
    ctx.arc(core.x, core.y, core.r * 0.985, 0, TURN);
    ctx.clip();
    ctx.globalCompositeOperation = 'lighter';
    swarm(core, time);
    ctx.fillStyle = glow(core, 0, 0.6, [
      [0, `rgba(${ICE},.26)`],
      [1, `rgba(${ICE},0)`],
    ]);
    ctx.fillRect(core.x - core.r, core.y - core.r, core.r * 2, core.r * 2);
    ctx.restore();
    rim(core);
    ring(core, time, true);
  };
}

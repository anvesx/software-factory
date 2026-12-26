// The orb's glass: the halo around it, the body, the lit rim and the highlight.
import { type Core, ICE } from './orb-ring.ts';

const TURN = Math.PI * 2;

export function glow(core: Core, from: number, to: number, stops: [number, string][]) {
  const { ctx, x, y, r } = core;
  const gradient = ctx.createRadialGradient(x, y, r * from, x, y, r * to);
  for (const [at, colour] of stops) gradient.addColorStop(at, colour);
  return gradient;
}

export function body({ ctx, x, y, r }: Core): void {
  const gradient = ctx.createRadialGradient(x - r * 0.36, y - r * 0.42, r * 0.05, x, y, r);
  gradient.addColorStop(0, 'rgba(226,238,255,.50)');
  gradient.addColorStop(0.4, `rgba(${ICE},.26)`);
  gradient.addColorStop(0.82, 'rgba(22,34,58,.70)');
  gradient.addColorStop(1, 'rgba(10,16,30,.88)');
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TURN);
  ctx.fillStyle = gradient;
  ctx.fill();
}

export function rim({ ctx, x, y, r, dpr }: Core): void {
  const stroke = (colour: string, from: number, to: number) => {
    ctx.strokeStyle = colour;
    ctx.beginPath();
    ctx.arc(x, y, r, from, to);
    ctx.stroke();
  };
  ctx.lineWidth = 1.3 * dpr;
  stroke(`rgba(${ICE},.62)`, 0, TURN);
  ctx.save();
  ctx.shadowColor = `rgba(${ICE},.95)`;
  ctx.shadowBlur = 12 * dpr;
  ctx.lineWidth = 1.7 * dpr;
  stroke('rgba(242,247,255,.88)', -2.55, -1.05);
  stroke(`rgba(${ICE},.8)`, -0.5, 0.62);
  ctx.restore();
  ctx.save();
  ctx.translate(x - r * 0.42, y - r * 0.5);
  ctx.rotate(-0.6);
  ctx.fillStyle = 'rgba(255,255,255,.10)';
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.3, r * 0.13, 0, 0, TURN);
  ctx.fill();
  ctx.restore();
}

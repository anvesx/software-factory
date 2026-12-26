// The orb's two tilted rings and the spark that circles one of them. Half is behind the glass.
const TURN = Math.PI * 2;
const TILT = -0.2;

export type Core = { ctx: CanvasRenderingContext2D; x: number; y: number; r: number; dpr: number };

export const ICE = '159,194,255';

function half({ ctx, x, y, r }: Core, wide: number, high: number, front: boolean) {
  ctx.beginPath();
  ctx.ellipse(x, y, r * wide, r * high, TILT, front ? 0 : Math.PI, front ? Math.PI : TURN);
  ctx.stroke();
}

export function ring(core: Core, time: number, front: boolean): void {
  const { ctx, x, y, r, dpr } = core;
  ctx.save();
  ctx.lineWidth = dpr;
  ctx.strokeStyle = `rgba(${ICE},${front ? 0.62 : 0.28})`;
  half(core, 1.74, 0.4, front);
  ctx.setLineDash([1.5 * dpr, 5 * dpr]);
  ctx.strokeStyle = `rgba(${ICE},${front ? 0.3 : 0.14})`;
  half(core, 2.05, 0.52, front);
  ctx.setLineDash([]);
  const angle = (time * 0.00045) % TURN;
  if (Math.sin(angle) > 0 === front) {
    const ex = Math.cos(angle) * r * 1.74;
    const ey = Math.sin(angle) * r * 0.4;
    ctx.shadowColor = `rgba(${ICE},1)`;
    ctx.shadowBlur = 10 * dpr;
    ctx.fillStyle = 'rgba(240,246,255,.95)';
    ctx.beginPath();
    const cos = Math.cos(TILT);
    const sin = Math.sin(TILT);
    ctx.arc(x + ex * cos - ey * sin, y + ex * sin + ey * cos, 1.8 * dpr, 0, TURN);
    ctx.fill();
  }
  ctx.restore();
}

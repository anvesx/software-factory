// Still dust and two faint arcs behind everything. Drawn once per size.
import { rng } from './random.ts';

const TURN = Math.PI * 2;

function arc(ctx: CanvasRenderingContext2D, colour: string, at: number[]) {
  const [x = 0, y = 0, rx = 0, ry = 0, tilt = 0] = at;
  ctx.strokeStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, tilt, 0, TURN);
  ctx.stroke();
}

export function dust(canvas: HTMLCanvasElement, width: number, height: number): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.scale(dpr, dpr);
  const next = rng(11);
  for (let i = 0; i < 170; i++) {
    ctx.fillStyle = `rgba(200,218,255,${(0.04 + next() * 0.26).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(next() * width, next() * height, 0.4 + next() * 0.9, 0, TURN);
    ctx.fill();
  }
  ctx.lineWidth = 1;
  const left = [width * 0.2, height * 0.48, width * 0.42, height * 0.62, -0.25];
  arc(ctx, 'rgba(150,180,235,.055)', left);
  const right = [width * 0.78, height * 1.02, width * 0.5, height * 0.4, 0.12];
  arc(ctx, 'rgba(255,170,100,.04)', right);
}

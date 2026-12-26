// The bundles of fine lines that run into the orb, as three layers of SVG paths.
import { hash, rng } from './random.ts';

export type End = { x: number; y: number; h: number };
export type Bundle = { key: string; a: End; b: End; n: number; far?: boolean };

const WARM = ['#DCE8FF', '#9FC2FF', '#FFE2B0', '#FFB27A'];
const DIM = '#62738F';
const at = (value: number) => value.toFixed(1);

function path({ a, b }: Bundle, next: () => number): string {
  const spread = Math.min(26, Math.abs(b.x - a.x) * 0.13);
  const from = a.y + (next() - 0.5) * a.h * 2;
  const to = b.y + (next() - 0.5) * b.h * 2;
  const bend = () => (next() - 0.5) * spread * 2;
  const [j1, j2] = [bend(), bend()];
  const c1 = a.x + (b.x - a.x) * (0.36 + next() * 0.16);
  const c2 = b.x - (b.x - a.x) * (0.4 + next() * 0.16);
  return `M${at(a.x)},${at(from)} C${at(c1)},${at(from + j1)} ${at(c2)},${at(to + j2)} ${at(b.x)},${at(to)}`;
}

/** Answers the markup of the line, glow and flow layers. */
export function strands(bundles: Bundle[]) {
  const layers = { line: '', glow: '', flow: '' };
  bundles.forEach((bundle, b) => {
    const next = rng(hash(bundle.key));
    const [opacity, flows, seconds] = bundle.far ? [0.3, 1, 9] : [0.44, 3, 6.5];
    for (let i = 0; i < bundle.n; i++) {
      const d = path(bundle, next);
      const colour = bundle.far ? DIM : (WARM[i % 5 === 3 ? 3 : i % 3 === 2 ? 2 : i % 2] ?? DIM);
      const faded = (opacity * (0.7 + (0.3 * ((i * 7) % 5)) / 4)).toFixed(2);
      layers.line += `<path pathLength="1" d="${d}" stroke="${colour}" stroke-opacity="${faded}"
        stroke-width="0.8" style="animation-delay:${120 + b * 22}ms"/>`;
      if (!bundle.far && i % 2 === 0) {
        layers.glow += `<path d="${d}" stroke="${colour}" stroke-opacity="${opacity}"
          stroke-width="3.2"/>`;
      }
      if (i >= flows) continue;
      const lasts = seconds * (0.8 + ((i * 13) % 7) / 10);
      const delay = ((i * 0.83 + b * 0.37) % lasts).toFixed(2);
      layers.flow += `<path pathLength="100" d="${d}" stroke="${bundle.far ? DIM : '#FFFFFF'}"
        stroke-width="1.5" style="animation-duration:${lasts.toFixed(2)}s;animation-delay:-${delay}s"/>`;
    }
  });
  return layers;
}

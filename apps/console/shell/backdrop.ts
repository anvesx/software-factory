// Places the dust, the strands and the orb for this window size, and keeps the orb turning.
import { dust } from './dust.ts';
import { orb } from './orb.ts';
import { type Bundle, strands } from './strands.ts';

function find<T extends Element>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`index.html has no element with id ${id}`);
  return found as unknown as T;
}

/** The design's two placings: centred over the sign-in card, or left in a band above the views. */
function place(signedIn: boolean, width: number, height: number) {
  const compact = width < 900;
  const scale = Math.min(width / 1440, height / 900);
  if (!signedIn) {
    const r = compact ? 58 : Math.min(104, Math.max(64, 104 * scale));
    return { x: width / 2, y: height * (height < 760 ? 0.33 : 0.355), r, compact };
  }
  const r = compact ? 48 : Math.min(72, Math.max(54, width * 0.045));
  return { x: compact ? width / 2 : Math.max(150, width * 0.17), y: r * 2 + 78, r, compact };
}

function bundles(width: number, core: ReturnType<typeof place>): Bundle[] {
  return [-1, 1].flatMap((side) => {
    const edge = side < 0 ? 0 : width;
    const into = { x: core.x + side * core.r * 0.96, y: core.y };
    const near = { a: { x: edge, y: core.y + side * -34, h: core.r * 0.9 }, n: 11 };
    const far = { a: { x: edge, y: core.y + side * 60, h: core.r * 1.6 }, n: 5, far: true };
    return [
      { key: `near${side}`, ...near, b: { ...into, h: core.r * 0.16 } },
      { key: `far${side}`, ...far, b: { ...into, h: core.r * 0.3 } },
    ];
  });
}

export function backdrop() {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = (_time: number) => {};
  let drawn = '';

  function layout(signedIn: boolean) {
    const width = window.innerWidth;
    const height = Math.max(window.innerHeight, 640);
    const size = `${signedIn} ${width} ${height}`;
    if (size === drawn) return;
    drawn = size;
    const core = place(signedIn, width, height);
    dust(find('dust'), width, height);
    frame = orb(find('orb'), core);
    // The design drops the strands on a narrow screen.
    const layers = strands(core.compact ? [] : bundles(width, core));
    for (const [name, markup] of Object.entries(layers)) {
      const svg = find<SVGElement>(`s-${name}`);
      svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
      svg.innerHTML = markup;
    }
    if (still.matches) frame(4000);
  }

  function turn(time: number) {
    if (!still.matches) frame(time);
    requestAnimationFrame(turn);
  }
  requestAnimationFrame(turn);
  return layout;
}

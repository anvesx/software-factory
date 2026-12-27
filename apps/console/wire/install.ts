/** Replaces the demo's script and clock with what the server says, and shows who signed in. */
import { stageRows, stateOf } from './live/run-state/state.ts';
import type { App, Wire } from './page.ts';
import { correctStages } from './words/stage-words.ts';
import type { ConsoleRun, RunState, Stages } from './words/types.ts';

type Logic = Record<string, unknown> & { STAGE: Stages };
type Atlas = { seeded(key: string, n: number, low: number, high: number): number[] };
/** What the design's own scripts leave on the page. */
export type Page = { App: App; Logic: Logic; Atlas: Atlas };

/** The demo worked runs out from a script and a clock. Here the server says how each one stands. */
export function installLogic({ Logic: logic, Atlas: atlas }: Page): void {
  const { STAGE } = logic;
  correctStages(STAGE);
  logic.runState = (run: ConsoleRun, now: number) => stateOf(run, now, STAGE);
  logic.stageView = (run: ConsoleRun, state: RunState) => stageRows(run, state, STAGE);
  logic.streamLines = (run: ConsoleRun) => run.extra;
  logic.localTime = (run: ConsoleRun, now: number) => now - run.start;
  // Bars drew random activity. Nothing measures activity yet, so they are flat.
  atlas.seeded = (_key, n) => Array.from({ length: n }, () => 0.3);
}

export function signIn({ app, me }: Wire): void {
  if (!me) return;
  const words = me.name
    .replace(/[^a-z ]/gi, ' ')
    .trim()
    .split(/\s+/);
  const initials = words
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  Object.assign(app.D.me, { name: me.name, email: me.email, groups: [] });
  app.D.me.initials = initials || '?';
  Object.assign(app.S, { auth: 'in', role: me.role, si: null });
}

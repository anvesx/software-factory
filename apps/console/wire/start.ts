import { makeApi } from './api.ts';
import { installLive } from './live-screen.ts';
import { honestActions, pageActions } from './other-actions.ts';
import type { App, Wire } from './page.ts';
import { makeRefresh } from './refresh.ts';
import { runActions } from './run-actions.ts';
import { installSeams } from './seams.ts';
import { stageRows, stateOf } from './state.ts';
import type { ConsoleRun, RunState, SessionAnswer, Stages } from './types.ts';

const EVERY_MS = 2000;

type Logic = Record<string, unknown> & { STAGE: Stages };
type Atlas = { seeded(key: string, n: number, low: number, high: number): number[] };
const page = globalThis as unknown as { App: App; Logic: Logic; Atlas: Atlas };

/** The demo worked runs out from a script and a clock. Here the server says how each one stands. */
function installLogic({ Logic: logic, Atlas: atlas }: typeof page): void {
  const { STAGE } = logic;
  logic.runState = (run: ConsoleRun, now: number) => stateOf(run, now, STAGE);
  logic.stageView = (run: ConsoleRun, state: RunState) => stageRows(run, state, STAGE);
  logic.streamLines = (run: ConsoleRun) => run.extra;
  logic.localTime = (run: ConsoleRun, now: number) => now - run.start;
  // Bars drew random activity. Nothing measures activity yet, so they are flat.
  atlas.seeded = (_key, n) => Array.from({ length: n }, () => 0.3);
}

function signIn({ app, me }: Wire): void {
  if (!me) return;
  const initials = me.name
    .replace(/[^a-z ]/gi, ' ')
    .trim()
    .split(/\s+/)
    .map((word) => word[0]);
  Object.assign(app.D.me, { name: me.name, email: me.email, groups: [] });
  app.D.me.initials = initials.join('').slice(0, 2).toUpperCase() || '?';
  Object.assign(app.S, { auth: 'in', role: me.role, si: null });
}

function addScript(src: string): Promise<void> {
  return new Promise((loaded, failed) => {
    const script = document.createElement('script');
    Object.assign(script, { src, onload: () => loaded(), onerror: () => failed(new Error(src)) });
    document.body.append(script);
  });
}

async function start(): Promise<void> {
  const app = page.App;
  const api = makeApi((url, init) => fetch(url, init));
  const { me, signInAs } = await api.get<SessionAnswer>('/api/session');
  const stages = page.Logic.STAGE;
  const wire: Wire = {
    ...{ app, api, stages, me, signInAs, tickets: [], busy: false },
    refresh: async () => undefined,
  };
  installLogic(page);
  installSeams(app, signInAs);
  installLive(wire);
  signIn(wire);
  Object.assign(app.S, { speed: 1, t: Date.now() / 1000, sel: '' });
  wire.refresh = makeRefresh(wire);
  const pick = app.DO.sel;
  Object.assign(app.DO, honestActions(wire), runActions(wire), pageActions(wire), {
    sel: (id: string) => {
      pick?.(id);
      void wire.refresh();
    },
  });
  app.GATED.start = 'start';
  await wire.refresh();
  // The design's last script draws the page, so it runs once there is something true to draw.
  await addScript('panels.js');
  setInterval(() => {
    app.S.t = Date.now() / 1000;
    if (!document.hidden) void wire.refresh();
  }, EVERY_MS);
}

void start();
